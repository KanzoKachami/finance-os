-- Группировка категорий бюджета: обязательные / запланированные / переменные / резерв.
-- Столбец называется category_group, а не group — group зарезервированное слово в SQL.
-- Безопасно для повторного запуска.

alter table budget_categories add column if not exists category_group text
  check (category_group in ('mandatory', 'planned', 'variable', 'reserve'));

update budget_categories set category_group = 'variable' where category_group is null;

alter table budget_categories alter column category_group set default 'variable';
alter table budget_categories alter column category_group set not null;

notify pgrst, 'reload schema';
