import type { Tone } from "@/lib/status";

export type WorkKind = "service" | "repair" | "parts";
export type LicenceKind = "registration" | "roadworthiness" | "insurance" | "driver" | "other";

export const WORK_KIND_LABEL: Record<WorkKind, string> = {
  service: "Service",
  repair: "Repair",
  parts: "Parts",
};

export const LICENCE_KIND_LABEL: Record<LicenceKind, string> = {
  registration: "Vehicle licence",
  roadworthiness: "Roadworthiness",
  insurance: "Insurance",
  driver: "Driver's licence",
  other: "Other",
};

export type PartView = {
  id: string;
  name: string;
  quantity: number;
  amountKobo: number;
};

export type WorkView = {
  id: string;
  vehicleId: string;
  kind: WorkKind;
  title: string;
  performedOn: string;
  odometerKm: number | null;
  shop: string;
  garageId: string | null;
  laborKobo: number;
  paidKobo: number;
  notes: string;
  nextDueOn: string | null;
  nextDueKm: number | null;
  parts: PartView[];
  reminder: string | null;
};

export type LicenceView = {
  id: string;
  vehicleId: string | null;
  vehicleLabel: string;
  kind: LicenceKind;
  name: string;
  referenceNo: string;
  issuer: string;
  issuedOn: string | null;
  dueOn: string | null;
  expiresOn: string | null;
  paidKobo: number;
  notes: string;
  sample: boolean;
  tone: Tone;
  stamp: string;
  detail: string;
};

export type Attention = {
  id: string;
  href: string;
  tone: "overdue" | "soon";
  title: string;
  detail: string;
  stamp: string;
  rank: number;
};

export type VehicleView = {
  id: string;
  nickname: string;
  make: string;
  model: string;
  year: number | null;
  plate: string;
  odometerKm: number;
  sample: boolean;
  title: string;
  spec: string;
  works: WorkView[];
  licences: LicenceView[];
  yearSpendKobo: number;
  lifetimeSpendKobo: number;
  attention: Attention | null;
};

export type Garage = {
  today: string;
  preview: boolean;
  hasSample: boolean;
  vehicles: VehicleView[];
  licences: LicenceView[];
  attention: Attention[];
  yearSpendKobo: number;
  licenceSpendKobo: number;
};
