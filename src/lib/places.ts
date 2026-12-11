import "server-only";

import { asDate } from "@/lib/format";
import { sql } from "@/lib/db";

export type GaragePlace = {
  id: string;
  name: string;
  area: string;
  phone: string;
  notes: string;
  visits: number;
};

export type GarageVisit = {
  id: string;
  vehicleId: string;
  vehicleTitle: string;
  title: string;
  performedOn: string;
  paidKobo: number;
};

export async function listGarages(owner: string): Promise<GaragePlace[]> {
  const rows = await sql<{
    id: string;
    name: string;
    area: string;
    phone: string;
    notes: string;
    visits: unknown;
  }>(
    `select g.id, g.name, g.area, g.phone, g.notes, count(s.id) as visits
     from garages g
     left join services s on s.garage_id = g.id and s.owner = g.owner
     where g.owner = $1
     group by g.id
     order by g.name asc`,
    [owner],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    area: row.area,
    phone: row.phone,
    notes: row.notes,
    visits: Number(row.visits ?? 0),
  }));
}

export async function loadGaragePlace(owner: string, id: string): Promise<GaragePlace | null> {
  const rows = await listGarages(owner);
  return rows.find((row) => row.id === id) ?? null;
}

export async function listVisits(owner: string, garageId: string): Promise<GarageVisit[]> {
  const rows = await sql<{
    id: string;
    vehicle_id: string;
    nickname: string;
    make: string;
    model: string;
    year: number | null;
    title: string;
    performed_on: unknown;
    paid_kobo: unknown;
  }>(
    `select s.id, s.vehicle_id, v.nickname, v.make, v.model, v.year, s.title, s.performed_on, s.paid_kobo
     from services s
     join vehicles v on v.id = s.vehicle_id
     where s.owner = $1 and s.garage_id = $2
     order by s.performed_on desc, s.created_at desc
     limit 100`,
    [owner, garageId],
  );
  return rows.map((row) => ({
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleTitle: row.nickname.trim() || [row.year, row.make, row.model].filter(Boolean).join(" "),
    title: row.title,
    performedOn: asDate(row.performed_on) ?? "",
    paidKobo: Number(row.paid_kobo),
  }));
}
