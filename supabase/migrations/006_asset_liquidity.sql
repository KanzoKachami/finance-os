-- Добавляет явную ликвидность к активам (низкая/средняя/высокая).
-- Безопасно для повторного запуска. Существующим активам присваивает
-- разумное значение по умолчанию на основе типа — то же самое, что
-- раньше подразумевалось эвристикой "cash/card/savings = ликвидные".

alter table assets add column if not exists liquidity text
  check (liquidity in ('low', 'medium', 'high'));

update assets set liquidity = case
  when type in ('cash', 'card') then 'high'
  when type = 'savings' then 'medium'
  else 'low'
end
where liquidity is null;

alter table assets alter column liquidity set default 'medium';
alter table assets alter column liquidity set not null;

notify pgrst, 'reload schema';
