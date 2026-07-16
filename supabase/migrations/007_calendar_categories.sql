-- Категории событий календаря — теперь управляемый пользователем список,
-- а не жёстко зашитый набор из 8 штук. Безопасно для повторного запуска.

create table if not exists calendar_categories (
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

notify pgrst, 'reload schema';
