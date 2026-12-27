export type VehicleRow = {
  vehicleKey: string | null; // normalized vehicle plate; the stable comparison key
  plate: string | null;
  chipNumber: string | null;
  rowNumber: number;
};
export type ChangeType =
  | "UNCHANGED" | "CHIP_REPLACED" | "NEW_VEHICLE"
  | "MISSING_VEHICLE" | "RETURNED_VEHICLE" | "DATA_ISSUE";
export type ComparedRow = VehicleRow & {
  previousChip: string | null;
  changeType: ChangeType;
  reason: string | null;
};

export function compareSnapshots(
  previous: Map<string, { chipNumber: string | null; present: boolean }>,
  current: VehicleRow[],
): ComparedRow[] {
  const counts = new Map<string, number>();
  for (const row of current) if (row.vehicleKey) counts.set(row.vehicleKey, (counts.get(row.vehicleKey) ?? 0) + 1);
  return current.map((row) => {
    if (!row.vehicleKey || !row.chipNumber) return { ...row, previousChip: null, changeType: "DATA_ISSUE", reason: "لوحة المركبة أو رقم الشريحة مفقود" };
    if ((counts.get(row.vehicleKey) ?? 0) > 1) return { ...row, previousChip: null, changeType: "DATA_ISSUE", reason: "لوحة المركبة مكررة داخل الملف الحالي؛ يلزم التحقق قبل المطابقة" };
    const old = previous.get(row.vehicleKey);
    if (!old) return { ...row, previousChip: null, changeType: "NEW_VEHICLE", reason: null };
    if (!old.present) return { ...row, previousChip: old.chipNumber, changeType: "RETURNED_VEHICLE", reason: "المركبة عادت بعد غياب؛ لا يسجل استبدال تلقائي" };
    if (old.chipNumber === row.chipNumber) return { ...row, previousChip: old.chipNumber, changeType: "UNCHANGED", reason: null };
    if (!old.chipNumber) return { ...row, previousChip: null, changeType: "DATA_ISSUE", reason: "لا توجد شريحة سابقة صالحة للمقارنة" };
    return { ...row, previousChip: old.chipNumber, changeType: "CHIP_REPLACED", reason: null };
  });
}

export function duplicateChipNumbers(rows: VehicleRow[]): Map<string, number[]> {
  const locations = new Map<string, number[]>();
  for (const row of rows) if (row.chipNumber) locations.set(row.chipNumber, [...(locations.get(row.chipNumber) ?? []), row.rowNumber]);
  return new Map([...locations].filter(([, rowNumbers]) => rowNumbers.length > 1));
}
export function duplicateVehicleKeys(rows: VehicleRow[]): Map<string, number[]> {
  const locations = new Map<string, number[]>();
  for (const row of rows) if (row.vehicleKey) locations.set(row.vehicleKey, [...(locations.get(row.vehicleKey) ?? []), row.rowNumber]);
  return new Map([...locations].filter(([, rowNumbers]) => rowNumbers.length > 1));
}
