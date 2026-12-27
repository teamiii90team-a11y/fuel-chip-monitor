import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { normalizeIdentifier } from "@/lib/normalize";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "يرجى اختيار ملف Excel." }, { status: 400 });
  if (file.size > 15 * 1024 * 1024) return NextResponse.json({ error: "الحد الأقصى لحجم الملف 15 ميجابايت." }, { status: 413 });
  const ext = file.name.toLowerCase().split(".").pop();
  if (!["xlsx", "xlsm"].includes(ext ?? "")) return NextResponse.json({ error: "صيغة الملف المدعومة هي XLSX." }, { status: 415 });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(Buffer.from(await file.arrayBuffer()));
  const ws = wb.worksheets[0];
  if (!ws || ws.rowCount < 2) return NextResponse.json({ error: "الملف لا يحتوي على صفوف بيانات كافية." }, { status: 422 });
  const headerRow = ws.getRow(1);
  const headers = headerRow.values.slice(1).map((v) => String(v ?? "").trim());
  const sample = [];
  for (let i = 2; i <= Math.min(ws.rowCount, 8); i++) {
    const row = ws.getRow(i);
    sample.push(headers.map((_, idx) => normalizeIdentifier(row.getCell(idx + 1).value)));
  }
  return NextResponse.json({ sheet: ws.name, headers, sample, totalRows: Math.max(0, ws.rowCount - 1), fileName: file.name });
}