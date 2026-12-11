create table garages (
  id uuid primary key,
  owner text not null,
  name text not null,
  area text not null default '',
  phone text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index garages_owner_idx on garages (owner, name);

alter table services add column garage_id uuid references garages (id) on delete set null;

alter table subscribers add column oobx_enabled boolean not null default true;
