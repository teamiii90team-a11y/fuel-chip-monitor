import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { pool } from "@/lib/db";
import { normalizeIdentifier, sha256 } from "@/lib/normalize";
import { validateMapping, type Mapping } from "@/lib/columns";
import { compareSnapshots, duplicateChipNumbers, duplicateVehicleKeys, type VehicleRow } from "@/lib/compare";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("file");
  const mappingRaw = form.get("mapping");
  const snapshotDateRaw = form.get("snapshotDate");
  if (!(file instanceof File) || typeof mappingRaw !== "string") return NextResponse.json({ error: "بيانات الاستيراد غير مكتملة." }, { status: 400 });
  const mapping = JSON.parse(mappingRaw) as Mapping;
  const buffer = Buffer.from(await file.arrayBuffer());
  const digest = sha256(buffer);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const dupe = await client.query("SELECT id FROM import_batches WHERE file_hash=$1", [digest]);
    if (dupe.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "تم استيراد هذا الملف مسبقًا.", duplicate: true }, { status: 409 }); }

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const ws = wb.worksheets[0];
    if (!ws) throw new Error("لا توجد ورقة عمل في الملف.");
    const headers = ws.getRow(1).values.slice(1).map(v => String(v ?? "").trim());
    validateMapping(headers, mapping);
    const idx = (name: string) => headers.indexOf(name) + 1;
    const rows: VehicleRow[] = [];
    const issues: { row: number; reason: string }[] = [];
    for (let r = 2; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const vehicleKey = normalizeIdentifier(row.getCell(idx(mapping.vehicleKey)).value);
      const chipNumber = normalizeIdentifier(row.getCell(idx(mapping.chipNumber)).value);
      const vehicleCode = mapping.vehicleCode ? normalizeIdentifier(row.getCell(idx(mapping.vehicleCode)).value) : null;
      const plate = vehicleKey;
      if (!vehicleKey || !chipNumber) { issues.push({ row: r, reason: "لوحة المركبة أو رقم الشريحة مفقود" }); continue; }
      rows.push({ vehicleKey, chipNumber, plate, rowNumber: r });
    }
    const duplicatedChips = duplicateChipNumbers(rows);
    const duplicatedKeys = duplicateVehicleKeys(rows);
    const duplicateRows = new Set([...duplicatedKeys.values()].flat());
    const eligibleRows = rows.filter(r => !duplicateRows.has(r.rowNumber));
    const batchResult = await client.query(
      `INSERT INTO import_batches(file_name,file_hash,snapshot_date,status,total_rows,valid_rows,issue_count)
       VALUES($1,$2,$3,'PROCESSING',$4,$5,$6) RETURNING id`,
      [file.name, digest, snapshotDateRaw || new Date().toISOString().slice(0,10), Math.max(0,ws.rowCount-1), eligibleRows.length, issues.length + duplicatedChips.size + duplicatedKeys.size]
    );
    const batchId = batchResult.rows[0].id as string;
    await client.query(`INSERT INTO weekly_snapshots(import_batch_id,snapshot_date,is_baseline) VALUES($1,$2,
      NOT EXISTS(SELECT 1 FROM weekly_snapshots))`,
      [batchId, snapshotDateRaw || new Date().toISOString().slice(0,10)]);

    const prevRows = await client.query(
      `SELECT DISTINCT ON (vs.vehicle_key) vs.vehicle_key,vs.chip_number,vs.is_present
       FROM vehicle_snapshots vs JOIN weekly_snapshots s ON s.id=vs.snapshot_id
       WHERE s.snapshot_date < $1 ORDER BY vs.vehicle_key,s.snapshot_date DESC`,
      [snapshotDateRaw || new Date().toISOString().slice(0,10)]
    );
    const previous = new Map<string,{chipNumber:string|null;present:boolean}>();
    for (const p of prevRows.rows) previous.set(p.vehicle_key,{chipNumber:p.chip_number,present:p.is_present});
    const comparison = prevRows.rowCount ? compareSnapshots(previous, eligibleRows) : eligibleRows.map(row => ({...row,previousChip:null,changeType:"UNCHANGED" as const,reason:"BASELINE: لا يتم احتساب استبدالات في النسخة المرجعية"}));
    const snap = await client.query("SELECT id FROM weekly_snapshots WHERE import_batch_id=$1",[batchId]);
    const snapshotId = snap.rows[0].id;

    for (const row of eligibleRows) {
      const vehicle = await client.query(
        `INSERT INTO vehicles(vehicle_key,vehicle_code,plate_number,first_seen_at,last_seen_at)
         VALUES($1,$2,$3,$4,$4) ON CONFLICT(vehicle_key) DO UPDATE SET
         vehicle_code=COALESCE(EXCLUDED.vehicle_code,vehicles.vehicle_code),plate_number=EXCLUDED.plate_number,last_seen_at=EXCLUDED.last_seen_at
         RETURNING id`,
        [row.vehicleKey,row.vehicleCode,row.plate,snapshotDateRaw || new Date().toISOString().slice(0,10)]
      );
      const chip = await client.query(`INSERT INTO chips(chip_number,first_seen_at,last_seen_at)
        VALUES($1,$2,$2) ON CONFLICT(chip_number) DO UPDATE SET last_seen_at=EXCLUDED.last_seen_at RETURNING id`,
        [row.chipNumber,snapshotDateRaw || new Date().toISOString().slice(0,10)]);
      const result = comparison.find(x=>x.vehicleKey===row.vehicleKey)!;
      await client.query(`INSERT INTO vehicle_snapshots(snapshot_id,vehicle_id,vehicle_key,vehicle_code,plate_number,chip_id,chip_number,is_present,change_type,source_row)
        VALUES($1,$2,$3,$4,$5,$6,$7,true,$8,$9)`,
        [snapshotId,vehicle.rows[0].id,row.vehicleKey,row.vehicleCode,row.plate,chip.rows[0].id,row.chipNumber,result.changeType,row.rowNumber]);
      if (result.changeType==="CHIP_REPLACED" && result.previousChip) {
        await client.query(`INSERT INTO chip_events(vehicle_id,old_chip_number,new_chip_number,event_date,import_batch_id,reason)
          VALUES($1,$2,$3,$4,$5,'تغير رقم الشريحة بين نسختين متتاليتين')`,
          [vehicle.rows[0].id,result.previousChip,row.chipNumber,snapshotDateRaw || new Date().toISOString().slice(0,10),batchId]);
      }
    }
    for (const [plateKey, rowNums] of duplicatedKeys) {
      await client.query(`INSERT INTO anomaly_cases(import_batch_id,case_type,severity,title,details) VALUES($1,'DUPLICATE_VEHICLE_PLATE','HIGH_PRIORITY',$2,$3)`, [batchId,`لوحة المركبة ${plateKey} مكررة`,JSON.stringify({plate:plateKey,sourceRows:rowNums})]);
    }
    for (const [chip, rowNums] of duplicatedChips) {
      await client.query(`INSERT INTO anomaly_cases(import_batch_id,case_type,severity,title,details)
        VALUES($1,'DUPLICATE_CHIP','HIGH_PRIORITY',$2,$3)`,
        [batchId,`الشريحة ${chip} مكررة`,JSON.stringify({chipNumber:chip,sourceRows:rowNums})]);
    }
    for (const [plateKey, rowNums] of duplicatedKeys) {
      for (const rowNum of rowNums) issues.push({row:rowNum,reason:`لوحة المركبة مكررة (${plateKey})؛ تم عزل السجل من المطابقة`});
    }
    for (const issue of issues) {
      await client.query(`INSERT INTO import_issues(import_batch_id,row_number,issue_type,details) VALUES($1,$2,'DATA_ISSUE',$3)`,
        [batchId,issue.row,issue.reason]);
    }
    await client.query(`UPDATE import_batches SET status='COMPLETED' WHERE id=$1`,[batchId]);
    await client.query(`INSERT INTO audit_logs(action,entity_type,entity_id,details) VALUES('IMPORT','IMPORT_BATCH',$1,$2)`,
      [batchId,JSON.stringify({fileName:file.name,rows:eligibleRows.length,issues:issues.length,duplicateChips:duplicatedChips.size,duplicatePlates:duplicatedKeys.size})]);
    await client.query("COMMIT");
    return NextResponse.json({ok:true,batchId,validRows:eligibleRows.length,issues:issues.length,duplicateChips:duplicatedChips.size,duplicatePlates:duplicatedKeys.size,baseline:prevRows.rowCount===0});
  } catch (e) {
    await client.query("ROLLBACK");
    return NextResponse.json({error:e instanceof Error?e.message:"فشل الاستيراد."},{status:422});
  } finally { client.release(); }
}