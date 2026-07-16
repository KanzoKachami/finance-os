-- Миграция: включаем Row Level Security на всех таблицах.
-- Выполнить в Supabase: SQL Editor → New query → вставить целиком → Run.
--
-- Логика: приложение однопользовательское, поэтому политика простая —
-- "разрешено всё, но только вошедшему в систему пользователю (authenticated)".
-- Анонимный доступ (anon-ключ без входа) не может ни читать, ни писать.

do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'user_profile', 'debts', 'payments', 'assets', 'goals', 'goal_debts',
      'budget_categories', 'budget_entries', 'calendar_events', 'ai_query_log',
      'daily_checkins'
    ])
  loop
    execute format('alter table %I enable row level security;', t);

    -- Политика "authenticated может всё" — имя политики включает таблицу,
    -- чтобы скрипт был безопасно перезапускаемым (drop if exists + create).
    execute format('drop policy if exists "authenticated_full_access" on %I;', t);
    execute format(
      'create policy "authenticated_full_access" on %I
         for all
         using (auth.role() = ''authenticated'')
         with check (auth.role() = ''authenticated'');',
      t
    );
  end loop;
end $$;
