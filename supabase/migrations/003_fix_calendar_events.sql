-- Выполнить, если таблицы calendar_events нет в Table Editor.
-- Безопасно: если таблица уже есть — ничего не сломает (if not exists).

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  date date not null,
  amount numeric not null,
  is_recurring boolean not null default false,
  debt_id uuid references debts(id) on delete set null
);

-- На случай, если PostgREST закэшировал старую схему и не видит новую таблицу:
notify pgrst, 'reload schema';
