create table subscribers (
  owner text primary key,
  email text not null default '',
  display_name text not null default '',
  role text not null default 'member' check (role in ('member', 'super_admin')),
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

create table subscriptions (
  id uuid primary key,
  owner text not null,
  plan text not null default 'annual' check (plan in ('annual')),
  status text not null check (status in ('active', 'revoked')),
  amount_kobo bigint not null,
  started_on date not null,
  renews_on date not null,
  cancelled_on date,
  created_at timestamptz not null default now()
);

create index subscriptions_owner_idx on subscriptions (owner, created_at desc);

create table subscription_payments (
  id uuid primary key,
  subscription_id uuid not null references subscriptions (id) on delete cascade,
  owner text not null,
  amount_kobo bigint not null,
  paid_on date not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index subscription_payments_owner_idx on subscription_payments (owner, paid_on desc);
