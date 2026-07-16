-- Миграция: ежедневный чек-ин общего баланса.
-- Выполнить в Supabase: SQL Editor → New query → вставить → Run.
-- Существующие таблицы не трогает, можно выполнять поверх текущей базы.

create table if not exists daily_checkins (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  total_balance numeric not null,
  created_at timestamptz not null default now()
);
