-- Finance OS — схема базы данных Supabase
-- Выполнить в Supabase: Project → SQL Editor → New query → вставить целиком → Run

create extension if not exists "pgcrypto";

create table user_profile (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  monthly_income numeric not null default 0,
  safety_cushion_target numeric not null default 0,
  created_at timestamptz not null default now()
);

create table debts (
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

create table payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references debts(id) on delete cascade,
  amount numeric not null,
  paid_at date not null,
  note text,
  created_at timestamptz not null default now()
);

create table assets (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  value numeric not null,
  valued_at date not null default current_date,
  liquidity text not null default 'medium' check (liquidity in ('low', 'medium', 'high'))
);

create table goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  target_amount numeric not null,
  current_amount numeric not null default 0,
  target_date date,
  created_at timestamptz not null default now()
);

create table goal_debts (
  goal_id uuid references goals(id) on delete cascade,
  debt_id uuid references debts(id) on delete cascade,
  primary key (goal_id, debt_id)
);

create table budget_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category_group text not null default 'variable' check (category_group in ('mandatory', 'planned', 'variable', 'reserve'))
);

create table budget_entries (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references budget_categories(id) on delete cascade,
  month int not null check (month between 1 and 12),
  year int not null,
  planned numeric not null default 0,
  actual numeric not null default 0
);

create table calendar_events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  date date not null,
  amount numeric not null,
  is_recurring boolean not null default false,
  debt_id uuid references debts(id) on delete set null
);

create table calendar_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sign int not null check (sign in (-1, 1)),
  created_at timestamptz not null default now()
);

insert into calendar_categories (name, sign)
values
  ('Зарплата', 1),
  ('Бонус', 1),
  ('Ипотека', -1),
  ('Коммуналка', -1),
  ('Поездка', -1),
  ('День рождения', -1),
  ('Крупная покупка', -1),
  ('Платёж по долгу', -1)
on conflict (name) do nothing;

create table ai_query_log (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  snapshot_used jsonb,
  created_at timestamptz not null default now()
);

-- Ежедневный чек-ин общего ликвидного баланса — основа для расчёта реального
-- темпа трат (не итемизированный учёт, а история одного числа в день).
create table daily_checkins (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  total_balance numeric not null,
  created_at timestamptz not null default now()
);

-- Горизонт планирования цели — для доски в стиле Trello.
alter table goals add column if not exists horizon text not null default 'now'
  check (horizon in ('now', 'year', 'mid', 'long'));

-- Row Level Security: см. supabase/migrations/004_enable_rls.sql —
-- он включает RLS на всех таблицах выше и должен запускаться после этого файла.
