import { daysUntil, formatDate, formatKm } from "@/lib/format";

export const SOON_DAYS = 30;
export const SOON_KM = 1000;

export type Tone = "overdue" | "soon" | "current" | "undated";

export function licenceTone(
  dueOn: string | null,
  expiresOn: string | null,
  today: string,
): Tone {
  if (!dueOn && !expiresOn) return "undated";
  if (expiresOn && expiresOn < today) return "overdue";
  if (dueOn && dueOn < today) return "overdue";
  if (expiresOn && daysUntil(expiresOn, today) <= SOON_DAYS) return "soon";
  if (dueOn && daysUntil(dueOn, today) <= SOON_DAYS) return "soon";
  return "current";
}

export function licenceStamp(
  dueOn: string | null,
  expiresOn: string | null,
  today: string,
): string {
  const tone = licenceTone(dueOn, expiresOn, today);
  if (tone === "undated") return "No date";
  if (tone === "current") return "Current";
  if (expiresOn && expiresOn < today) return "Expired";
  if (dueOn && dueOn < today) return "Overdue";
  if (expiresOn && daysUntil(expiresOn, today) <= SOON_DAYS) return "Expiring";
  return "Due soon";
}

export function licenceDetail(
  dueOn: string | null,
  expiresOn: string | null,
  today: string,
): string {
  const bits: string[] = [];
  if (dueOn) {
    const days = daysUntil(dueOn, today);
    bits.push(days < 0 ? `Renewal was due ${formatDate(dueOn)}` : `Renewal due ${formatDate(dueOn)}`);
  }
  if (expiresOn) {
    const days = daysUntil(expiresOn, today);
    bits.push(days < 0 ? `Expired ${formatDate(expiresOn)}` : `Expires ${formatDate(expiresOn)}`);
  }
  if (bits.length === 0) return "Add a due date or an expiry date to track this.";
  return bits.join(" · ");
}

export function serviceTone(
  nextDueOn: string | null,
  nextDueKm: number | null,
  odometerKm: number,
  today: string,
): Tone | null {
  const dateOver = Boolean(nextDueOn && nextDueOn < today);
  const dateSoon = Boolean(nextDueOn && !dateOver && daysUntil(nextDueOn, today) <= SOON_DAYS);
  const kmOver = nextDueKm != null && odometerKm >= nextDueKm;
  const kmSoon = nextDueKm != null && !kmOver && odometerKm >= nextDueKm - SOON_KM;
  if (!dateOver && !dateSoon && !kmOver && !kmSoon) return null;
  if (dateOver || kmOver) return "overdue";
  return "soon";
}

export function serviceReminder(
  nextDueOn: string | null,
  nextDueKm: number | null,
  odometerKm: number,
  today: string,
): string | null {
  const tone = serviceTone(nextDueOn, nextDueKm, odometerKm, today);
  if (!nextDueOn && nextDueKm == null) return null;
  const bits: string[] = [];
  if (nextDueOn) bits.push(formatDate(nextDueOn));
  if (nextDueKm != null) {
    const left = nextDueKm - odometerKm;
    bits.push(left >= 0 ? `${formatKm(nextDueKm)} (${formatKm(left)} to go)` : formatKm(nextDueKm));
  }
  const prefix = tone === "overdue" ? "Overdue" : tone === "soon" ? "Coming up" : "Next due";
  return `${prefix}: ${bits.join(" or ")}`;
}
