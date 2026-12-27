export type Mapping = { vehicleKey: string; chipNumber: string; vehicleCode?: string };
export function validateMapping(headers: string[], mapping: Mapping) {
  const required = [mapping.vehicleKey, mapping.chipNumber];
  if (required.some((x) => !x || !headers.includes(x))) throw new Error("يجب تحديد عمود لوحة المركبة وعمود رقم الشريحة.");
  if (mapping.vehicleKey === mapping.chipNumber) throw new Error("لا يمكن استخدام العمود نفسه للوحة المركبة ورقم الشريحة.");
  if (mapping.vehicleCode && !headers.includes(mapping.vehicleCode)) throw new Error("عمود الرقم الداخلي المحدد غير موجود.");
}
