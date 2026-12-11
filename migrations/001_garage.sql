create table vehicles (
  id uuid primary key,
  owner text not null,
  nickname text not null default '',
  make text not null,
  model text not null,
  year integer,
  plate text not null default '',
  odometer_km integer not null default 0,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create index vehicles_owner_idx on vehicles (owner);

create table services (
  id uuid primary key,
  owner text not null,
  vehicle_id uuid not null references vehicles (id) on delete cascade,
  kind text not null check (kind in ('service', 'repair', 'parts')),
  title text not null,
  performed_on date not null,
  odometer_km integer,
  shop text not null default '',
  labor_kobo bigint not null default 0,
  paid_kobo bigint not null default 0,
  notes text not null default '',
  next_due_on date,
  next_due_km integer,
  created_at timestamptz not null default now()
);

create index services_owner_performed_idx on services (owner, performed_on desc);

create table service_parts (
  id uuid primary key,
  service_id uuid not null references services (id) on delete cascade,
  name text not null,
  quantity numeric(8, 2) not null default 1,
  amount_kobo bigint not null default 0,
  position integer not null default 0
);

create index service_parts_service_idx on service_parts (service_id, position);

create table licences (
  id uuid primary key,
  owner text not null,
  vehicle_id uuid references vehicles (id) on delete cascade,
  kind text not null check (kind in ('registration', 'roadworthiness', 'insurance', 'driver', 'other')),
  name text not null,
  reference_no text not null default '',
  issuer text not null default '',
  issued_on date,
  due_on date,
  expires_on date,
  paid_kobo bigint not null default 0,
  notes text not null default '',
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

create index licences_owner_idx on licences (owner);
