-- Полная схема Finance OS, безопасная для повторного запуска.
-- Выполнить целиком: Supabase → SQL Editor → New query → вставить → Run.
-- Каждая таблица создаётся только "если её ещё нет" — не сломает то,
-- что уже могло существовать, и досоздаст то, чего не хватает.

create extension if not exists "pgcrypto";

create table if not exists user_profile (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  monthly_income numeric not null default 0,
  safety_cushion_target numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists debts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in ('bank', 'person', 'supplier')),
  principal numeric not null,
  remaining numeric not null,
  interest_rate numeric not null default 0,
  opened_at date not null,
  last_payment_at date,
  next_payment_due date,
  min_payment numeric not null default 0,
  status text not null default 'active' check (status in ('active', 'closed', 'in_dispute')),
  priority int not null default 0,
  has_court_case boolean not null default false,
  has_enforcement boolean not null default false,
  has_agreement boolean not null default false,
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references debts(id) on delete cascade,
  amount numeric not null,
  paid_at date not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  value numeric not null,
  valued_at date not null default current_date
);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  target_amount numeric not null,
  current_amount numeric not null default 0,
  target_date date,
  created_at timestamptz not null default now()
);

create table if not exists goal_debts (
  goal_id uuid references goals(id) on delete cascade,
  debt_id uuid references debts(id) on delete cascade,
  primary key (goal_id, debt_id)
);

create table if not exists budget_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table if not exists budget_entries (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references budget_categories(id) on delete cascade,
  month int not null check (month between 1 and 12),
  year int not null,
  planned numeric not null default 0,
  actual numeric not null default 0
);

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  date date not null,
  amount numeric not null,
  is_recurring boolean not null default false,
  debt_id uuid references debts(id) on delete set null
);

create table if not exists ai_query_log (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  snapshot_used jsonb,
  created_at timestamptz not null default now()
);

create table if not exists daily_checkins (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  total_balance numeric not null,
  created_at timestamptz not null default now()
);

notify pgrst, 'reload schema';
