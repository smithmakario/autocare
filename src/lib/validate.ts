import { parseNaira } from "@/lib/format";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export function parseText(
  value: FormDataEntryValue | null,
  label: string,
  max: number,
  required: boolean,
): Parsed<string> {
  if (typeof value !== "string") {
    return required ? { ok: false, error: `${label} is required.` } : { ok: true, value: "" };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? { ok: false, error: `${label} is required.` } : { ok: true, value: "" };
  }
  if (trimmed.length > max) {
    return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  }
  return { ok: true, value: trimmed };
}

export function parseDateField(
  value: FormDataEntryValue | null,
  label: string,
  required: boolean,
): Parsed<string | null> {
  if (typeof value !== "string" || value.trim() === "") {
    return required
      ? { ok: false, error: `${label} is required.` }
      : { ok: true, value: null };
  }
  const date = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: `${label} needs a real calendar date.` };
  }
  const [year, month, day] = date.split("-").map(Number);
  if (year < 1990 || year > 2100) {
    return { ok: false, error: `${label} is outside the years this log keeps.` };
  }
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return { ok: false, error: `${label} needs a real calendar date.` };
  }
  return { ok: true, value: date };
}

export function parseYear(
  value: FormDataEntryValue | null,
  todayYear: number,
): Parsed<number | null> {
  if (typeof value !== "string" || value.trim() === "") return { ok: true, value: null };
  if (!/^\d{4}$/.test(value.trim())) {
    return { ok: false, error: "Year should be four digits." };
  }
  const year = Number(value.trim());
  if (year < 1950 || year > todayYear + 1) {
    return { ok: false, error: "Year looks outside a car this log would track." };
  }
  return { ok: true, value: year };
}

export function parseKm(
  value: FormDataEntryValue | null,
  label: string,
  required: boolean,
): Parsed<number | null> {
  if (typeof value !== "string" || value.trim() === "") {
    return required
      ? { ok: false, error: `${label} is required.` }
      : { ok: true, value: null };
  }
  if (!/^\d{1,7}$/.test(value.trim())) {
    return { ok: false, error: `${label} should be a whole number of kilometres.` };
  }
  const km = Number(value.trim());
  if (km > 5_000_000) return { ok: false, error: `${label} looks too high.` };
  return { ok: true, value: km };
}

export function parseMoney(
  value: FormDataEntryValue | null,
  label: string,
): Parsed<number> {
  if (typeof value !== "string") return { ok: true, value: 0 };
  const kobo = parseNaira(value);
  if (kobo == null) {
    return { ok: false, error: `${label} should be an amount in naira, such as 18500 or 18500.50.` };
  }
  return { ok: true, value: kobo };
}

export type PartInput = {
  name: string;
  quantity: string;
  amountKobo: number;
};

export function parseParts(value: FormDataEntryValue | null): Parsed<PartInput[]> {
  if (typeof value !== "string" || value.trim() === "") return { ok: true, value: [] };
  if (value.length > 20_000) {
    return { ok: false, error: "The parts list is too long." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return { ok: false, error: "The parts list could not be read." };
  }
  if (!Array.isArray(parsed)) return { ok: false, error: "The parts list could not be read." };
  if (parsed.length > 24) return { ok: false, error: "A single job can list up to 24 parts." };

  const parts: PartInput[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "The parts list could not be read." };
    }
    const record = item as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    const quantityRaw = typeof record.quantity === "string" ? record.quantity.trim() : "";
    const amountRaw = typeof record.amount === "string" ? record.amount.trim() : "";
    if (!name && !amountRaw) continue;
    if (!name) return { ok: false, error: "Each part needs a name." };
    if (name.length > 80) {
      return { ok: false, error: "Part names must be 80 characters or fewer." };
    }
    const quantity = quantityRaw === "" ? "1" : quantityRaw;
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(quantity) || Number(quantity) <= 0) {
      return { ok: false, error: `Quantity for ${name} should be a number up to 9999.99.` };
    }
    const amountKobo = parseNaira(amountRaw);
    if (amountKobo == null) {
      return { ok: false, error: `Amount for ${name} should be in naira.` };
    }
    parts.push({ name, quantity, amountKobo });
  }
  return { ok: true, value: parts };
}

export function parseChoice<T extends string>(
  value: FormDataEntryValue | null,
  allowed: readonly T[],
  label: string,
): Parsed<T> {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) {
    return { ok: true, value: value as T };
  }
  return { ok: false, error: `${label} is not a known choice.` };
}

export function parseOptionalUuid(value: FormDataEntryValue | null): Parsed<string | null> {
  if (typeof value !== "string" || value.trim() === "" || value === "none") {
    return { ok: true, value: null };
  }
  if (!isUuid(value)) return { ok: false, error: "Choose a car from the garage." };
  return { ok: true, value: value };
}
