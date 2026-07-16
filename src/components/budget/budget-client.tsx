"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import type { BudgetCategory, BudgetCategoryGroup, BudgetEntry, CalendarEvent } from "@/lib/types";
import { getCategories, getEntries, getAllEntries, seedStandardCategories, createCategory } from "@/lib/queries/budget";
import { createClient } from "@/lib/supabase/client";
import { expandRecurringEvents } from "@/engine/calendar-engine";
import { computeMonthlyActualSpend } from "@/engine/burn-rate-engine";
import type { Checkin } from "@/lib/queries/checkins";
import { BudgetRow } from "@/components/budget/budget-row";
import { Card, MetricCard } from "@/components/ui/card";
import { Button, Input, Select } from "@/components/ui/form";

const MONTH_NAMES = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

const GROUPS: { value: BudgetCategoryGroup; label: string; hint: string }[] = [
  { value: "mandatory", label: "Обязательные платежи", hint: "Нельзя не заплатить: аренда, кредиты, коммуналка" },
  { value: "planned", label: "Запланированные", hint: "Заранее известные разовые траты: ремонт, поездка, подарки" },
  { value: "variable", label: "Переменные", hint: "Меняются месяц от месяца: еда, развлечения, транспорт" },
  { value: "reserve", label: "Резерв", hint: "Откладываете, а не тратите: инвестиции, подушка" },
];

export function BudgetClient({
  initialCategories,
  initialEntries,
  initialAllEntries,
  initialMonth,
  initialYear,
  events,
  checkins,
}: {
  initialCategories: BudgetCategory[];
  initialEntries: BudgetEntry[];
  initialAllEntries: BudgetEntry[];
  initialMonth: number;
  initialYear: number;
  /** Сырые события календаря (все, не за один месяц) — доход на выбранный месяц считается здесь. */
  events: CalendarEvent[];
  checkins: Checkin[];
}) {
  const [supabase] = useState(() => createClient());
  const [categories, setCategories] = useState(initialCategories);
  const [entries, setEntries] = useState(initialEntries);
  const [allEntries, setAllEntries] = useState(initialAllEntries);
  const [month, setMonth] = useState(initialMonth);
  const [year, setYear] = useState(initialYear);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryGroup, setNewCategoryGroup] = useState<BudgetCategoryGroup>("variable");
  const [loading, setLoading] = useState(false);

  const loadEntries = useCallback(
    async (m: number, y: number) => {
      setLoading(true);
      try {
        const [monthEntries, all] = await Promise.all([getEntries(supabase, m, y), getAllEntries(supabase)]);
        setEntries(monthEntries);
        setAllEntries(all);
      } finally {
        setLoading(false);
      }
    },
    [supabase]
  );

  useEffect(() => {
    loadEntries(month, year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  function changeMonth(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
  }

  async function refreshAll() {
    await Promise.all([refreshCategories(), loadEntries(month, year)]);
  }

  async function refreshCategories() {
    setCategories(await getCategories(supabase));
  }

  async function handleSeed() {
    await seedStandardCategories(supabase, categories);
    await refreshCategories();
  }

  async function handleAddCategory() {
    if (!newCategoryName.trim()) return;
    await createCategory(supabase, newCategoryName.trim(), newCategoryGroup);
    setNewCategoryName("");
    await refreshCategories();
  }

  // Доход на выбранный месяц — тянется из Календаря (зарплата, бонусы и т.п.),
  // а не вводится вручную. Это и есть "план на месяц" в терминах zero-based budgeting.
  const monthIncome = useCallback(
    (m: number, y: number) => {
      const monthStart = new Date(y, m - 1, 1);
      const monthEnd = new Date(y, m, 0, 23, 59, 59);
      const monthEvents = expandRecurringEvents(events, monthStart, monthEnd);
      return monthEvents.filter((e) => e.amount > 0).reduce((sum, e) => sum + e.amount, 0);
    },
    [events]
  );

  // Реальный расход месяца для переноса остатка: факт, если заполнен, иначе план —
  // тот же принцип, что и в Календаре, чтобы остаток не противоречил другим разделам.
  function monthSpend(entriesForMonth: BudgetEntry[]): number {
    return entriesForMonth.reduce((s, e) => s + (e.actual > 0 ? e.actual : e.planned), 0);
  }

  const monthlyIncome = useMemo(() => monthIncome(month, year), [monthIncome, month, year]);

  // Остаток переносится между месяцами: излишек/перерасход прошлого месяца
  // становится частью доступных денег в следующем. Считаем цепочкой по всем
  // месяцам, где есть хоть одна запись в Бюджете, до (не включая) выбранного.
  const monthsWithData = useMemo(() => {
    const keys = new Set(allEntries.map((e) => `${e.year}-${e.month}`));
    return Array.from(keys)
      .map((k) => {
        const [y, m] = k.split("-").map(Number);
        return { year: y, month: m };
      })
      .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
  }, [allEntries]);

  const carryoverAtStart = useMemo(() => {
    let sum = 0;
    for (const { year: y, month: m } of monthsWithData) {
      if (y > year || (y === year && m >= month)) break;
      const entriesForMonth = allEntries.filter((e) => e.month === m && e.year === y);
      sum += monthIncome(m, y) - monthSpend(entriesForMonth);
    }
    return sum;
  }, [monthsWithData, allEntries, monthIncome, month, year]);

  const totalPlanned = entries.reduce((s, e) => s + e.planned, 0);
  const totalActual = entries.reduce((s, e) => s + e.actual, 0);
  const availableThisMonth = carryoverAtStart + monthlyIncome;
  const toAllocate = availableThisMonth - totalPlanned;
  const thisMonthSpend = monthSpend(entries);
  const endOfMonthBalance = availableThisMonth - thisMonthSpend;

  // Сверочная цифра: реальная общая трата за месяц по чек-инам (не по категориям —
  // приложение не ведёт учёт трат по чекам, но общую сумму видно из динамики баланса).
  const actualSpendCheck = useMemo(
    () => computeMonthlyActualSpend(checkins, events, month, year),
    [checkins, events, month, year]
  );

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" onClick={() => changeMonth(-1)}>←</Button>
        <div className="text-sm text-text-primary w-40 text-center">
          {MONTH_NAMES[month - 1]} {year}
        </div>
        <Button variant="ghost" onClick={() => changeMonth(1)}>→</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
        <MetricCard
          label="Остаток на начало месяца"
          value={`${carryoverAtStart.toLocaleString("ru-RU")} ₽`}
          hint="Перенос излишка/перерасхода с прошлых месяцев"
          tone={carryoverAtStart >= 0 ? "success" : "danger"}
        />
        <MetricCard
          label="Доход (из Календаря)"
          value={`${monthlyIncome.toLocaleString("ru-RU")} ₽`}
          hint="Зарплата/бонусы за этот месяц"
        />
        <MetricCard label="Распределено по категориям" value={`${totalPlanned.toLocaleString("ru-RU")} ₽`} />
        <MetricCard
          label="Доступно к распределению"
          value={`${toAllocate.toLocaleString("ru-RU")} ₽`}
          hint="Остаток на начало + доход − план"
          tone={toAllocate >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <MetricCard
          label="Остаток на конец месяца"
          value={`${endOfMonthBalance.toLocaleString("ru-RU")} ₽`}
          hint="Перейдёт в следующий месяц"
          tone={endOfMonthBalance >= 0 ? "success" : "danger"}
        />
        <MetricCard
          label="План vs факт"
          value={`${(totalPlanned - totalActual).toLocaleString("ru-RU")} ₽`}
          tone={totalPlanned - totalActual >= 0 ? "success" : "danger"}
        />
      </div>

      <Card className="mb-6">
        <div className="text-sm font-medium text-text-primary mb-1">Сверка: факт по чек-инам</div>
        <div className="text-xs text-text-muted mb-2">
          Общая сумма реальных трат за месяц, посчитанная из динамики баланса (Dashboard → чек-ины),
          а не из того, что вы вписали по категориям. Приложение не ведёт учёт по чекам, поэтому разбивки
          по категориям здесь нет — только общий ориентир, чтобы проверить, не занижен ли факт в таблице ниже.
        </div>
        {actualSpendCheck ? (
          <div className="flex items-center gap-4">
            <span className="text-lg font-mono text-text-primary">
              {Math.round(actualSpendCheck.totalSpend).toLocaleString("ru-RU")} ₽
            </span>
            <span className="text-xs text-text-muted">по {actualSpendCheck.sampleSize} чек-инам за месяц</span>
            {Math.abs(actualSpendCheck.totalSpend - totalActual) > Math.max(5000, totalActual * 0.15) && (
              <span className="text-xs text-warning">
                Расходится с введённым фактом ({totalActual.toLocaleString("ru-RU")} ₽) больше чем на 15% —
                возможно, факт по категориям занижен.
              </span>
            )}
          </div>
        ) : (
          <div className="text-xs text-text-muted">
            Нужно минимум 2 чек-ина в этом месяце — сейчас недостаточно данных.
          </div>
        )}
      </Card>

      {categories.length === 0 ? (
        <Card className="mb-6">
          <div className="text-sm text-text-muted mb-3">Категорий ещё нет.</div>
          <Button onClick={handleSeed}>Добавить стандартный набор категорий</Button>
        </Card>
      ) : (
        GROUPS.map((group) => {
          const groupCategories = categories.filter((c) => c.group === group.value);
          if (groupCategories.length === 0) return null;
          const groupPlanned = groupCategories.reduce(
            (s, c) => s + (entries.find((e) => e.categoryId === c.id)?.planned ?? 0),
            0
          );

          return (
            <Card key={group.value} className="mb-6">
              <div className="flex items-center justify-between mb-0.5">
                <div className="text-sm font-medium text-text-primary">{group.label}</div>
                <div className="text-xs font-mono text-text-muted">{groupPlanned.toLocaleString("ru-RU")} ₽</div>
              </div>
              <div className="text-xs text-text-muted mb-3">{group.hint}</div>

              <div className="grid grid-cols-12 gap-2 text-xs text-text-muted mb-2 px-0">
                <div className="col-span-3">Категория</div>
                <div className="col-span-2">План, ₽</div>
                <div className="col-span-2">Факт, ₽</div>
                <div className="col-span-2">Разница</div>
                <div className="col-span-2">Группа</div>
                <div className="col-span-1" />
              </div>
              {loading ? (
                <div className="text-xs text-text-muted py-2">Загрузка…</div>
              ) : (
                groupCategories.map((c) => (
                  <BudgetRow
                    key={c.id}
                    category={c}
                    entry={entries.find((e) => e.categoryId === c.id)}
                    month={month}
                    year={year}
                    onChange={refreshAll}
                  />
                ))
              )}
            </Card>
          );
        })
      )}

      <Card>
        <div className="text-sm font-medium text-text-primary mb-3">Добавить категорию</div>
        <div className="flex gap-2">
          <Input
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Название категории"
            className="max-w-xs"
          />
          <Select
            value={newCategoryGroup}
            onChange={(e) => setNewCategoryGroup(e.target.value as BudgetCategoryGroup)}
            className="w-52"
          >
            {GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </Select>
          <Button onClick={handleAddCategory}>Добавить</Button>
        </div>
      </Card>
    </div>
  );
}
