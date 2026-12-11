import "server-only";

import { sql, usesLocalDatabase, withTransaction } from "@/lib/db";
import {
  asDate,
  asInt,
  asNumber,
  vehicleSpec,
  vehicleTitle,
} from "@/lib/format";
import { insertSample } from "@/lib/sample";
import type { Attention, Garage, LicenceKind, LicenceView, PartView, VehicleView, WorkKind, WorkView } from "@/lib/models";
import {
  licenceDetail,
  licenceStamp,
  licenceTone,
  serviceReminder,
  serviceTone,
} from "@/lib/status";

export type { Attention, Garage, LicenceView, VehicleView, WorkView };

type VehicleRow = {
  id: string;
  nickname: string;
  make: string;
  model: string;
  year: number | null;
  plate: string;
  odometer_km: unknown;
  sample: boolean;
};

type ServiceRow = {
  id: string;
  vehicle_id: string;
  kind: WorkKind;
  title: string;
  performed_on: unknown;
  odometer_km: unknown;
  shop: string;
  garage_id: string | null;
  labor_kobo: unknown;
  paid_kobo: unknown;
  notes: string;
  next_due_on: unknown;
  next_due_km: unknown;
};

type PartRow = {
  id: string;
  service_id: string;
  name: string;
  quantity: unknown;
  amount_kobo: unknown;
};

type LicenceRow = {
  id: string;
  vehicle_id: string | null;
  kind: LicenceKind;
  name: string;
  reference_no: string;
  issuer: string;
  issued_on: unknown;
  due_on: unknown;
  expires_on: unknown;
  paid_kobo: unknown;
  notes: string;
  sample: boolean;
};

export async function loadGarage(owner: string, today: string, preview: boolean): Promise<Garage> {
  if (usesLocalDatabase() && process.env.NEXT_PHASE !== "phase-production-build") {
    await withTransaction(async (query) => {
      const count = await query<{ count: number }>(
        "select count(*)::int as count from vehicles where owner = $1",
        [owner],
      );
      const prefs = await query<{ examples_off: boolean }>(
        "select examples_off from subscribers where owner = $1",
        [owner],
      );
      if (Number(count[0]?.count ?? 0) === 0 && prefs[0]?.examples_off !== true) {
        await insertSample(query, owner, today);
      }
    });
  }

  const [vehicleRows, serviceRows, partRows, licenceRows] = await Promise.all([
    sql<VehicleRow>(
      `select id, nickname, make, model, year, plate, odometer_km, sample
       from vehicles where owner = $1 order by created_at asc limit 100`,
      [owner],
    ),
    sql<ServiceRow>(
      `select id, vehicle_id, kind, title, performed_on, odometer_km, shop, garage_id,
              labor_kobo, paid_kobo, notes, next_due_on, next_due_km
       from services where owner = $1
       order by performed_on desc, created_at desc limit 500`,
      [owner],
    ),
    sql<PartRow>(
      `select p.id, p.service_id, p.name, p.quantity, p.amount_kobo
       from service_parts p
       join services s on s.id = p.service_id
       where s.owner = $1
       order by p.position asc, p.name asc`,
      [owner],
    ),
    sql<LicenceRow>(
      `select id, vehicle_id, kind, name, reference_no, issuer, issued_on, due_on,
              expires_on, paid_kobo, notes, sample
       from licences where owner = $1
       order by created_at asc limit 300`,
      [owner],
    ),
  ]);

  const partsByService = new Map<string, PartView[]>();
  for (const row of partRows) {
    const list = partsByService.get(row.service_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      quantity: asNumber(row.quantity),
      amountKobo: asInt(row.amount_kobo),
    });
    partsByService.set(row.service_id, list);
  }

  const year = today.slice(0, 4);
  const worksByVehicle = new Map<string, WorkView[]>();
  for (const row of serviceRows) {
    const performedOn = asDate(row.performed_on);
    if (!performedOn) continue;
    const work: WorkView = {
      id: row.id,
      vehicleId: row.vehicle_id,
      kind: row.kind,
      title: row.title,
      performedOn,
      odometerKm: row.odometer_km == null ? null : asInt(row.odometer_km),
      shop: row.shop,
      garageId: row.garage_id,
      laborKobo: asInt(row.labor_kobo),
      paidKobo: asInt(row.paid_kobo),
      notes: row.notes,
      nextDueOn: asDate(row.next_due_on),
      nextDueKm: row.next_due_km == null ? null : asInt(row.next_due_km),
      parts: partsByService.get(row.id) ?? [],
      reminder: null,
    };
    const list = worksByVehicle.get(row.vehicle_id) ?? [];
    list.push(work);
    worksByVehicle.set(row.vehicle_id, list);
  }

  const vehicleLabels = new Map<string, string>();
  const vehicles: VehicleView[] = vehicleRows.map((row) => {
    const base = {
      id: row.id,
      nickname: row.nickname,
      make: row.make,
      model: row.model,
      year: row.year == null ? null : asInt(row.year),
      plate: row.plate,
      odometerKm: asInt(row.odometer_km),
      sample: row.sample,
    };
    const title = vehicleTitle(base);
    vehicleLabels.set(row.id, title);
    const works = worksByVehicle.get(row.id) ?? [];
    // A later repair that does not set its own interval leaves the previous
    // service reminder in force. A later job that does set one replaces it.
    const scheduled = works.find((work) => work.nextDueOn || work.nextDueKm != null);
    if (scheduled) {
      scheduled.reminder = serviceReminder(
        scheduled.nextDueOn,
        scheduled.nextDueKm,
        base.odometerKm,
        today,
      );
    }
    const tone = scheduled
      ? serviceTone(scheduled.nextDueOn, scheduled.nextDueKm, base.odometerKm, today)
      : null;
    const attention: Attention | null =
      scheduled && (tone === "overdue" || tone === "soon")
        ? {
            id: `work-${scheduled.id}`,
            href: `/vehicles/${row.id}#work-${scheduled.id}`,
            tone,
            title: `${title}: ${scheduled.title}`,
            detail: scheduled.reminder ?? "A service date is coming up.",
            stamp: tone === "overdue" ? "Overdue" : "Due soon",
            rank: reminderRank(scheduled, base.odometerKm, today),
          }
        : null;
    return {
      ...base,
      title,
      spec: vehicleSpec(base),
      works,
      licences: [],
      yearSpendKobo: works
        .filter((work) => work.performedOn.startsWith(year))
        .reduce((sum, work) => sum + work.paidKobo, 0),
      lifetimeSpendKobo: works.reduce((sum, work) => sum + work.paidKobo, 0),
      attention,
    };
  });

  const licences: LicenceView[] = licenceRows.map((row) => {
    const dueOn = asDate(row.due_on);
    const expiresOn = asDate(row.expires_on);
    const vehicleLabel = row.vehicle_id
      ? (vehicleLabels.get(row.vehicle_id) ?? "A car no longer in the garage")
      : "Not tied to one car";
    return {
      id: row.id,
      vehicleId: row.vehicle_id,
      vehicleLabel,
      kind: row.kind,
      name: row.name,
      referenceNo: row.reference_no,
      issuer: row.issuer,
      issuedOn: asDate(row.issued_on),
      dueOn,
      expiresOn,
      paidKobo: asInt(row.paid_kobo),
      notes: row.notes,
      sample: row.sample,
      tone: licenceTone(dueOn, expiresOn, today),
      stamp: licenceStamp(dueOn, expiresOn, today),
      detail: licenceDetail(dueOn, expiresOn, today),
    };
  });

  for (const vehicle of vehicles) {
    vehicle.licences = licences.filter((licence) => licence.vehicleId === vehicle.id);
  }

  const attention: Attention[] = [
    ...vehicles.flatMap((vehicle) => (vehicle.attention ? [vehicle.attention] : [])),
    ...licences
      .filter((licence) => licence.tone === "overdue" || licence.tone === "soon")
      .map((licence) => ({
        id: `licence-${licence.id}`,
        href: `/licences#licence-${licence.id}`,
        tone: licence.tone as "overdue" | "soon",
        title: licence.name,
        detail: `${licence.vehicleLabel}. ${licence.detail}`,
        stamp: licence.stamp,
        rank: licenceRank(licence, today),
      })),
  ].sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title));

  return {
    today,
    preview,
    hasSample: vehicles.some((vehicle) => vehicle.sample) || licences.some((licence) => licence.sample),
    vehicles,
    licences,
    attention,
    yearSpendKobo: vehicles.reduce((sum, vehicle) => sum + vehicle.yearSpendKobo, 0),
    licenceSpendKobo: licences.reduce((sum, licence) => sum + licence.paidKobo, 0),
  };
}

function reminderRank(work: WorkView, odometerKm: number, today: string): number {
  const dateRank = work.nextDueOn ? dateRankFrom(work.nextDueOn, today) : 10_000;
  const kmRank =
    work.nextDueKm == null ? 10_000 : Math.max(-365, Math.min(365, work.nextDueKm - odometerKm));
  return Math.min(dateRank, kmRank);
}

function licenceRank(licence: LicenceView, today: string): number {
  const ranks = [licence.dueOn, licence.expiresOn]
    .filter((date): date is string => Boolean(date))
    .map((date) => dateRankFrom(date, today));
  return ranks.length === 0 ? 10_000 : Math.min(...ranks);
}

function dateRankFrom(iso: string, today: string): number {
  const target = Date.parse(`${iso}T00:00:00Z`);
  const start = Date.parse(`${today}T00:00:00Z`);
  return Math.round((target - start) / 86_400_000);
}
