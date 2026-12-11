"use server";

import { randomUUID } from "node:crypto";
import { refresh, revalidatePath } from "next/cache";
import { IdentityError } from "../../cursor/identity";
import { assertWriteAllowed, WriteRefused } from "@/lib/csrf";
import { sql, withTransaction } from "@/lib/db";
import { todayLagos } from "@/lib/format";
import { insertSample } from "@/lib/sample";
import { readSession } from "@/lib/session";
import {
  isUuid,
  parseChoice,
  parseDateField,
  parseKm,
  parseMoney,
  parseOptionalUuid,
  parseParts,
  parseText,
  parseYear,
  type Parsed,
} from "@/lib/validate";

export type ActionResult = { ok: true; redirectTo?: string } | { ok: false; error: string };

const WORK_KINDS = ["service", "repair", "parts"] as const;
const LICENCE_KINDS = ["registration", "roadworthiness", "insurance", "driver", "other"] as const;

async function begin(): Promise<{ owner: string } | { error: string }> {
  try {
    await assertWriteAllowed();
    const session = await readSession();
    if (session.state === "signed-out") return { error: "Sign in with Cursor to change this garage." };
    if (session.state === "automated") {
      return { error: "A signed-in person needs an active year before this garage can change." };
    }
    if (!session.access.superAdmin && !session.access.active) {
      return { error: "Subscribe for ₦1,000 a year to change this garage." };
    }
    return { owner: session.access.owner };
  } catch (error) {
    if (error instanceof IdentityError) {
      return { error: "Sign in with Cursor to change this garage." };
    }
    if (error instanceof WriteRefused) {
      return { error: "That request was refused." };
    }
    console.error("garage action failed");
    return { error: "Something went wrong. Try again." };
  }
}

function fail(parsed: Parsed<unknown>): ActionResult | null {
  if (parsed.ok) return null;
  return { ok: false, error: parsed.error };
}

function saved(): { ok: true } {
  revalidatePath("/", "layout");
  refresh();
  return { ok: true };
}

export async function saveVehicle(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw.trim() !== "" ? idRaw.trim() : null;
  if (id && !isUuid(id)) return { ok: false, error: "That car is not in your garage." };

  const nickname = parseText(formData.get("nickname"), "Nickname", 40, false);
  const make = parseText(formData.get("make"), "Make", 60, true);
  const model = parseText(formData.get("model"), "Model", 60, true);
  const plate = parseText(formData.get("plate"), "Plate", 16, false);
  const year = parseYear(formData.get("year"), Number(todayLagos().slice(0, 4)));
  const odometer = parseKm(formData.get("odometerKm"), "Odometer", true);
  for (const parsed of [nickname, make, model, plate, year, odometer]) {
    const error = fail(parsed);
    if (error) return error;
  }
  if (!nickname.ok || !make.ok || !model.ok || !plate.ok || !year.ok || !odometer.ok) {
    return { ok: false, error: "Check the car details and try again." };
  }
  if (odometer.value == null) return { ok: false, error: "Odometer is required." };

  const plateValue = plate.value.toUpperCase();
  try {
    if (id) {
      const rows = await sql<{ id: string }>(
        `update vehicles
         set nickname = $1, make = $2, model = $3, year = $4, plate = $5, odometer_km = $6
         where id = $7 and owner = $8
         returning id`,
        [nickname.value, make.value, model.value, year.value, plateValue, odometer.value, id, gate.owner],
      );
      if (rows.length === 0) return { ok: false, error: "That car is not in your garage." };
    } else {
      await sql(
        `insert into vehicles (id, owner, nickname, make, model, year, plate, odometer_km)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [randomUUID(), gate.owner, nickname.value, make.value, model.value, year.value, plateValue, odometer.value],
      );
    }
  } catch {
    console.error("save vehicle failed");
    return { ok: false, error: "The car could not be saved. Try again." };
  }
  return saved();
}

export async function deleteVehicle(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  const id = formData.get("id");
  if (typeof id !== "string" || !isUuid(id)) {
    return { ok: false, error: "That car is not in your garage." };
  }
  try {
    const rows = await sql<{ id: string }>(
      "delete from vehicles where id = $1 and owner = $2 returning id",
      [id, gate.owner],
    );
    if (rows.length === 0) return { ok: false, error: "That car is not in your garage." };
  } catch {
    console.error("delete vehicle failed");
    return { ok: false, error: "The car could not be removed. Try again." };
  }
  const result = saved();
  return { ...result, redirectTo: "/" };
}

export async function saveGarage(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  const name = parseText(formData.get("name"), "Garage name", 80, true);
  const area = parseText(formData.get("area"), "Area", 80, false);
  const phone = parseText(formData.get("phone"), "Phone", 40, false);
  const notes = parseText(formData.get("notes"), "Notes", 500, false);
  for (const parsed of [name, area, phone, notes]) {
    const error = fail(parsed);
    if (error) return error;
  }
  if (!name.ok || !area.ok || !phone.ok || !notes.ok) {
    return { ok: false, error: "Check the garage and try again." };
  }
  const id = randomUUID();
  try {
    await sql(
      `insert into garages (id, owner, name, area, phone, notes) values ($1, $2, $3, $4, $5, $6)`,
      [id, gate.owner, name.value, area.value, phone.value, notes.value],
    );
  } catch {
    console.error("save garage failed");
    return { ok: false, error: "The garage could not be saved. Try again." };
  }
  const result = saved();
  return { ...result, redirectTo: `/garages/${id}` };
}

export async function deleteGarage(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  const id = formData.get("id");
  if (typeof id !== "string" || !isUuid(id)) return { ok: false, error: "That garage is not on your list." };
  try {
    const rows = await sql<{ id: string }>(
      "delete from garages where id = $1 and owner = $2 returning id",
      [id, gate.owner],
    );
    if (rows.length === 0) return { ok: false, error: "That garage is not on your list." };
  } catch {
    console.error("delete garage failed");
    return { ok: false, error: "The garage could not be removed. Try again." };
  }
  const result = saved();
  return { ...result, redirectTo: "/garages" };
}

export async function saveWork(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw.trim() !== "" ? idRaw.trim() : null;
  if (id && !isUuid(id)) return { ok: false, error: "That job is not in your log." };

  const vehicleId = parseOptionalUuid(formData.get("vehicleId"));
  const kind = parseChoice(formData.get("kind"), WORK_KINDS, "Kind of work");
  const title = parseText(formData.get("title"), "What was done", 120, true);
  const performedOn = parseDateField(formData.get("performedOn"), "Date", true);
  const odometer = parseKm(formData.get("odometerKm"), "Odometer", false);
  const shop = parseText(formData.get("shop"), "Workshop", 120, false);
  const garageRaw = formData.get("garageId");
  const garageId = typeof garageRaw === "string" && garageRaw.trim() !== "" ? garageRaw.trim() : null;
  if (garageId && !isUuid(garageId)) return { ok: false, error: "Choose a garage from your list." };
  const labor = parseMoney(formData.get("labor"), "Labour");
  const paid = parseMoney(formData.get("paid"), "Amount paid");
  const notes = parseText(formData.get("notes"), "Notes", 2000, false);
  const nextDueOn = parseDateField(formData.get("nextDueOn"), "Next due date", false);
  const nextDueKm = parseKm(formData.get("nextDueKm"), "Next due kilometres", false);
  const parts = parseParts(formData.get("parts"));

  for (const parsed of [
    vehicleId,
    kind,
    title,
    performedOn,
    odometer,
    shop,
    labor,
    paid,
    notes,
    nextDueOn,
    nextDueKm,
    parts,
  ]) {
    const error = fail(parsed);
    if (error) return error;
  }
  if (
    !vehicleId.ok ||
    !kind.ok ||
    !title.ok ||
    !performedOn.ok ||
    !odometer.ok ||
    !shop.ok ||
    !labor.ok ||
    !paid.ok ||
    !notes.ok ||
    !nextDueOn.ok ||
    !nextDueKm.ok ||
    !parts.ok
  ) {
    return { ok: false, error: "Check the job and try again." };
  }
  if (!vehicleId.value || !performedOn.value) {
    return { ok: false, error: "Choose the car and the date." };
  }

  const partsTotal = parts.value.reduce((sum, part) => sum + part.amountKobo, 0);
  const paidKobo = formData.get("paid")?.toString().trim() ? paid.value : labor.value + partsTotal;

  try {
    await withTransaction(async (query) => {
      const owned = await query<{ id: string }>(
        "select id from vehicles where id = $1 and owner = $2",
        [vehicleId.value, gate.owner],
      );
      if (owned.length === 0) throw new Error("missing-vehicle");

      let shopName = shop.value;
      if (garageId) {
        const garage = await query<{ name: string }>(
          "select name from garages where id = $1 and owner = $2",
          [garageId, gate.owner],
        );
        if (garage.length === 0) throw new Error("missing-garage");
        shopName = garage[0]?.name ?? shopName;
      }

      const workId = id ?? randomUUID();
      if (id) {
        const updated = await query<{ id: string }>(
          `update services
           set vehicle_id = $1, kind = $2, title = $3, performed_on = $4, odometer_km = $5,
               shop = $6, labor_kobo = $7, paid_kobo = $8, notes = $9, next_due_on = $10, next_due_km = $11,
               garage_id = $12
           where id = $13 and owner = $14
           returning id`,
          [
            vehicleId.value,
            kind.value,
            title.value,
            performedOn.value,
            odometer.value,
            shopName,
            labor.value,
            paidKobo,
            notes.value,
            nextDueOn.value,
            nextDueKm.value,
            garageId,
            id,
            gate.owner,
          ],
        );
        if (updated.length === 0) throw new Error("missing-work");
        await query("delete from service_parts where service_id = $1", [id]);
      } else {
        await query(
          `insert into services (
             id, owner, vehicle_id, kind, title, performed_on, odometer_km, shop,
             labor_kobo, paid_kobo, notes, next_due_on, next_due_km, garage_id
           ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
          [
            workId,
            gate.owner,
            vehicleId.value,
            kind.value,
            title.value,
            performedOn.value,
            odometer.value,
            shopName,
            labor.value,
            paidKobo,
            notes.value,
            nextDueOn.value,
            nextDueKm.value,
            garageId,
          ],
        );
      }

      for (const [index, part] of parts.value.entries()) {
        await query(
          `insert into service_parts (id, service_id, name, quantity, amount_kobo, position)
           values ($1, $2, $3, $4, $5, $6)`,
          [randomUUID(), workId, part.name, part.quantity, part.amountKobo, index],
        );
      }

      if (odometer.value != null) {
        await query(
          `update vehicles set odometer_km = $1
           where id = $2 and owner = $3 and odometer_km < $1`,
          [odometer.value, vehicleId.value, gate.owner],
        );
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "missing-vehicle") {
      return { ok: false, error: "That car is not in your garage." };
    }
    if (error instanceof Error && error.message === "missing-work") {
      return { ok: false, error: "That job is not in your log." };
    }
    if (error instanceof Error && error.message === "missing-garage") {
      return { ok: false, error: "That garage is not on your list." };
    }
    console.error("save work failed");
    return { ok: false, error: "The job could not be saved. Try again." };
  }
  return saved();
}

export async function deleteWork(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  const id = formData.get("id");
  if (typeof id !== "string" || !isUuid(id)) {
    return { ok: false, error: "That job is not in your log." };
  }
  try {
    const rows = await sql<{ id: string }>(
      "delete from services where id = $1 and owner = $2 returning id",
      [id, gate.owner],
    );
    if (rows.length === 0) return { ok: false, error: "That job is not in your log." };
  } catch {
    console.error("delete work failed");
    return { ok: false, error: "The job could not be removed. Try again." };
  }
  return saved();
}

export async function saveLicence(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };

  const idRaw = formData.get("id");
  const id = typeof idRaw === "string" && idRaw.trim() !== "" ? idRaw.trim() : null;
  if (id && !isUuid(id)) return { ok: false, error: "That licence is not in your log." };

  const vehicleId = parseOptionalUuid(formData.get("vehicleId"));
  const kind = parseChoice(formData.get("kind"), LICENCE_KINDS, "Kind of licence");
  const name = parseText(formData.get("name"), "Name", 80, true);
  const referenceNo = parseText(formData.get("referenceNo"), "Reference", 40, false);
  const issuer = parseText(formData.get("issuer"), "Issuer", 80, false);
  const issuedOn = parseDateField(formData.get("issuedOn"), "Issued date", false);
  const dueOn = parseDateField(formData.get("dueOn"), "Due date", false);
  const expiresOn = parseDateField(formData.get("expiresOn"), "Expiration date", false);
  const paid = parseMoney(formData.get("paid"), "Amount paid");
  const notes = parseText(formData.get("notes"), "Notes", 2000, false);

  for (const parsed of [vehicleId, kind, name, referenceNo, issuer, issuedOn, dueOn, expiresOn, paid, notes]) {
    const error = fail(parsed);
    if (error) return error;
  }
  if (
    !vehicleId.ok ||
    !kind.ok ||
    !name.ok ||
    !referenceNo.ok ||
    !issuer.ok ||
    !issuedOn.ok ||
    !dueOn.ok ||
    !expiresOn.ok ||
    !paid.ok ||
    !notes.ok
  ) {
    return { ok: false, error: "Check the licence and try again." };
  }

  try {
    await withTransaction(async (query) => {
      if (vehicleId.value) {
        const owned = await query<{ id: string }>(
          "select id from vehicles where id = $1 and owner = $2",
          [vehicleId.value, gate.owner],
        );
        if (owned.length === 0) throw new Error("missing-vehicle");
      }
      if (id) {
        const updated = await query<{ id: string }>(
          `update licences
           set vehicle_id = $1, kind = $2, name = $3, reference_no = $4, issuer = $5,
               issued_on = $6, due_on = $7, expires_on = $8, paid_kobo = $9, notes = $10
           where id = $11 and owner = $12
           returning id`,
          [
            vehicleId.value,
            kind.value,
            name.value,
            referenceNo.value,
            issuer.value,
            issuedOn.value,
            dueOn.value,
            expiresOn.value,
            paid.value,
            notes.value,
            id,
            gate.owner,
          ],
        );
        if (updated.length === 0) throw new Error("missing-licence");
      } else {
        await query(
          `insert into licences (
             id, owner, vehicle_id, kind, name, reference_no, issuer,
             issued_on, due_on, expires_on, paid_kobo, notes
           ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            randomUUID(),
            gate.owner,
            vehicleId.value,
            kind.value,
            name.value,
            referenceNo.value,
            issuer.value,
            issuedOn.value,
            dueOn.value,
            expiresOn.value,
            paid.value,
            notes.value,
          ],
        );
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "missing-vehicle") {
      return { ok: false, error: "That car is not in your garage." };
    }
    if (error instanceof Error && error.message === "missing-licence") {
      return { ok: false, error: "That licence is not in your log." };
    }
    console.error("save licence failed");
    return { ok: false, error: "The licence could not be saved. Try again." };
  }
  return saved();
}

export async function deleteLicence(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  const id = formData.get("id");
  if (typeof id !== "string" || !isUuid(id)) {
    return { ok: false, error: "That licence is not in your log." };
  }
  try {
    const rows = await sql<{ id: string }>(
      "delete from licences where id = $1 and owner = $2 returning id",
      [id, gate.owner],
    );
    if (rows.length === 0) return { ok: false, error: "That licence is not in your log." };
  } catch {
    console.error("delete licence failed");
    return { ok: false, error: "The licence could not be removed. Try again." };
  }
  return saved();
}

export async function loadSample(): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  try {
    const inserted = await withTransaction((query) => insertSample(query, gate.owner, todayLagos()));
    if (!inserted) {
      return { ok: false, error: "Example cars are already in the garage." };
    }
  } catch {
    console.error("load sample failed");
    return { ok: false, error: "The example garage could not be loaded. Try again." };
  }
  return saved();
}

export async function clearSample(formData: FormData): Promise<ActionResult> {
  const gate = await begin();
  if ("error" in gate) return { ok: false, error: gate.error };
  try {
    await withTransaction(async (query) => {
      await query("delete from vehicles where owner = $1 and sample = true", [gate.owner]);
      await query("delete from licences where owner = $1 and sample = true", [gate.owner]);
      await query("update subscribers set examples_off = true where owner = $1", [gate.owner]);
    });
  } catch {
    console.error("clear sample failed");
    return { ok: false, error: "The examples could not be removed. Try again." };
  }
  const result = saved();
  if (formData.get("redirect") === "home") return { ...result, redirectTo: "/" };
  return result;
}
