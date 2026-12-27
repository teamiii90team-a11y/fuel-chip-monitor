export function normalizeIdentifier(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  // ExcelJS returns numbers for numeric cells. Convert without scientific notation.
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return Number.isInteger(value) ? String(value) : String(value).trim();
  }
  if (typeof value === "object" && value && "text" in value) {
    return normalizeIdentifier((value as { text: unknown }).text);
  }
  const s = String(value).replace(/\s+/g, " ").trim();
  return s.length ? s : null;
}

export function normalizeHeader(value: unknown): string {
  return String(value ?? "").trim().toLocaleLowerCase();
}

export function sha256(buffer: Buffer): string {
  return require("node:crypto").createHash("sha256").update(buffer).digest("hex");
}
