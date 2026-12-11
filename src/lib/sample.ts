import "server-only";

import { randomUUID } from "node:crypto";
import { shiftDate } from "@/lib/format";
import type { Query } from "@/lib/db";

function kobo(naira: number): number {
  return naira * 100;
}

export async function insertSample(query: Query, owner: string, today: string): Promise<boolean> {
  await query("select pg_advisory_xact_lock(7421901)");
  const existing = await query<{ count: string | number }>(
    "select count(*)::int as count from vehicles where owner = $1 and sample = true",
    [owner],
  );
  if (Number(existing[0]?.count ?? 0) > 0) return false;

  const corolla = randomUUID();
  const crv = randomUUID();
  const oil = randomUUID();
  const brakes = randomUUID();
  const major = randomUUID();
  const crvService = randomUUID();

  await query(
    `insert into vehicles (id, owner, nickname, make, model, year, plate, odometer_km, sample)
     values ($1, $2, $3, $4, $5, $6, $7, $8, true), ($9, $2, $10, $11, $12, $13, $14, $15, true)`,
    [
      corolla,
      owner,
      "Ikeja runabout",
      "Toyota",
      "Corolla",
      2016,
      "LSD-482KJ",
      84210,
      crv,
      "Family CR-V",
      "Honda",
      "CR-V",
      2019,
      "KJA-219FG",
      51340,
    ],
  );

  const jobs: Array<[string, string, string, string, string, number | null, string, number, number, string, string | null, number | null]> = [
    [
      oil,
      corolla,
      "service",
      "Oil and filters",
      shiftDate(today, -400),
      72100,
      "Allen Avenue Motors",
      kobo(7000),
      kobo(28600),
      "",
      null,
      null,
    ],
    [
      brakes,
      corolla,
      "repair",
      "Front brake overhaul",
      shiftDate(today, -180),
      79880,
      "Opebi Brake Works",
      kobo(15000),
      kobo(85000),
      "Pads were down to the metal. Discs replaced as a pair.",
      null,
      null,
    ],
    [
      major,
      corolla,
      "service",
      "Major service",
      shiftDate(today, -30),
      84210,
      "Allen Avenue Motors",
      kobo(8000),
      kobo(37500),
      "",
      shiftDate(today, 150),
      94210,
    ],
    [
      crvService,
      crv,
      "service",
      "Oil service",
      shiftDate(today, -20),
      51340,
      "Adeola Odeku Service",
      kobo(12000),
      kobo(50500),
      "",
      shiftDate(today, 160),
      52040,
    ],
  ];

  for (const job of jobs) {
    await query(
      `insert into services (
         id, owner, vehicle_id, kind, title, performed_on, odometer_km, shop,
         labor_kobo, paid_kobo, notes, next_due_on, next_due_km
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [job[0], owner, job[1], job[2], job[3], job[4], job[5], job[6], job[7], job[8], job[9], job[10], job[11]],
    );
  }

  const workshops: Array<[string, string]> = [
    ["Allen Avenue Motors", "Ikeja"],
    ["Opebi Brake Works", "Opebi"],
    ["Adeola Odeku Service", "Victoria Island"],
  ];
  for (const [name, area] of workshops) {
    const id = randomUUID();
    await query(
      `insert into garages (id, owner, name, area) values ($1, $2, $3, $4)`,
      [id, owner, name, area],
    );
    await query(
      `update services set garage_id = $1 where owner = $2 and shop = $3`,
      [id, owner, name],
    );
  }

  const parts: Array<[string, string, string, number]> = [
    [oil, "Engine oil 5W-30", "4", kobo(18000)],
    [oil, "Oil filter", "1", kobo(3600)],
    [brakes, "Front brake pads", "1", kobo(22000)],
    [brakes, "Brake discs", "2", kobo(48000)],
    [major, "Engine oil 5W-30", "4", kobo(18500)],
    [major, "Oil filter", "1", kobo(4200)],
    [major, "Air filter", "1", kobo(6800)],
    [crvService, "Engine oil 0W-20", "5", kobo(24000)],
    [crvService, "Oil filter", "1", kobo(5500)],
    [crvService, "Cabin filter", "1", kobo(9000)],
  ];
  for (const [index, part] of parts.entries()) {
    await query(
      `insert into service_parts (id, service_id, name, quantity, amount_kobo, position)
       values ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), part[0], part[1], part[2], part[3], index],
    );
  }

  const papers: Array<[string | null, string, string, string, string, string | null, string | null, string | null, number]> = [
    [
      corolla,
      "roadworthiness",
      "Roadworthiness certificate",
      "RWC-11920",
      "State inspection office",
      shiftDate(today, -370),
      shiftDate(today, -20),
      shiftDate(today, -12),
      kobo(10500),
    ],
    [
      corolla,
      "insurance",
      "Third-party insurance",
      "POL-88341",
      "Harbor Assurance",
      shiftDate(today, -357),
      null,
      shiftDate(today, 8),
      kobo(45000),
    ],
    [
      corolla,
      "registration",
      "Vehicle licence",
      "VL-20481",
      "State licensing office",
      shiftDate(today, -340),
      shiftDate(today, 18),
      shiftDate(today, 25),
      kobo(15600),
    ],
    [
      null,
      "driver",
      "Driver's licence",
      "DL-552190",
      "Road safety office",
      shiftDate(today, -800),
      shiftDate(today, 14),
      shiftDate(today, 40),
      kobo(6500),
    ],
    [
      crv,
      "insurance",
      "Comprehensive insurance",
      "POL-44102",
      "Harbor Assurance",
      shiftDate(today, -160),
      null,
      shiftDate(today, 200),
      kobo(186000),
    ],
    [
      crv,
      "registration",
      "Vehicle licence",
      "VL-77310",
      "State licensing office",
      shiftDate(today, -150),
      shiftDate(today, 190),
      shiftDate(today, 210),
      kobo(21500),
    ],
  ];

  for (const paper of papers) {
    await query(
      `insert into licences (
         id, owner, vehicle_id, kind, name, reference_no, issuer,
         issued_on, due_on, expires_on, paid_kobo, sample
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)`,
      [randomUUID(), owner, ...paper],
    );
  }
  return true;
}
