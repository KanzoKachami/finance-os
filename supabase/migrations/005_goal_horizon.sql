-- Добавляет горизонт планирования к целям (для доски в стиле Trello).
-- Безопасно для повторного запуска.

alter table goals add column if not exists horizon text not null default 'now'
  check (horizon in ('now', 'year', 'mid', 'long'));

notify pgrst, 'reload schema';
