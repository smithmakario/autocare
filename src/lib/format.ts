const MAX_KOBO = 100_000_000_000;

export function todayLagos(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function shiftDate(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

/** Same calendar day one or more years later. 29 Feb lands on 28 Feb when the target year is not a leap year. */
export function addYears(iso: string, years: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const target = year + years;
  const leap = target % 4 === 0 && (target % 100 !== 0 || target % 400 === 0);
  const clamped = month === 2 && day === 29 && !leap ? 28 : day;
  const date = new Date(Date.UTC(target, month - 1, clamped));
  return date.toISOString().slice(0, 10);
}

export function daysUntil(iso: string, today: string): number {
  const target = Date.parse(`${iso}T00:00:00Z`);
  const start = Date.parse(`${today}T00:00:00Z`);
  return Math.round((target - start) / 86_400_000);
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatNaira(kobo: number): string {
  const sign = kobo < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(kobo));
  const naira = Math.floor(abs / 100);
  const cents = abs % 100;
  const grouped = naira.toLocaleString("en-NG");
  if (cents === 0) return `${sign}₦${grouped}`;
  return `${sign}₦${grouped}.${String(cents).padStart(2, "0")}`;
}

export function formatNairaInput(kobo: number): string {
  const abs = Math.abs(Math.trunc(kobo));
  const naira = Math.floor(abs / 100);
  const cents = abs % 100;
  if (cents === 0) return String(naira);
  return `${naira}.${String(cents).padStart(2, "0")}`;
}

export function parseNaira(raw: string): number | null {
  const cleaned = raw.trim().replace(/[₦,\s]/g, "");
  if (cleaned === "") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(kobo) || kobo > MAX_KOBO) return null;
  return kobo;
}

export function formatKm(km: number): string {
  return `${km.toLocaleString("en-NG")} km`;
}

export function formatQuantity(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toLocaleString("en-NG", { maximumFractionDigits: 2 });
}

export function asInt(value: unknown): number {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (typeof value === "bigint") {
    const n = Number(value);
    if (Number.isSafeInteger(n)) return n;
  }
  if (typeof value === "string" && /^-?\d+$/.test(value)) {
    const n = Number(value);
    if (Number.isSafeInteger(n)) return n;
  }
  throw new Error("Unexpected integer from the database");
}

export function asDate(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return null;
}

export function asNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  throw new Error("Unexpected number from the database");
}

export function vehicleTitle(vehicle: {
  nickname: string;
  year: number | null;
  make: string;
  model: string;
}): string {
  if (vehicle.nickname.trim()) return vehicle.nickname.trim();
  return vehicleSpec(vehicle);
}

export function vehicleSpec(vehicle: {
  year: number | null;
  make: string;
  model: string;
}): string {
  return [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");
}
