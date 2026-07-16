"use client";

import { useState, useCallback, useMemo } from "react";
import type { CalendarEvent, Debt, BudgetEntry } from "@/lib/types";
import { getEvents } from "@/lib/queries/calendar";
import { getDebts } from "@/lib/queries/debts";
import { getAllEntries } from "@/lib/queries/budget";
import { createClient } from "@/lib/supabase/client";
import { expandRecurringEvents, buildDebtPaymentEvents, type ExpandedEvent } from "@/engine/calendar-engine";
import { toLocalDateString, parseLocalDate } from "@/lib/date-utils";
import { NewEventForm } from "@/components/calendar/new-event-form";
import { EventRow } from "@/components/calendar/event-row";
import { CalendarCategoryManager } from "@/components/calendar/category-manager";
import type { CalendarCategory } from "@/lib/queries/calendar-categories";
import { MonthCalendarGrid } from "@/components/calendar/month-calendar-grid";
import { MonthsOfYearOverview, YearsOverview } from "@/components/calendar/period-overview";
import { Card, MetricCard } from "@/components/ui/card";
import { Button } from "@/components/ui/form";

const MONTH_NAMES = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

export function CalendarClient({
  initialEvents,
  initialDebts,
  initialCategories,
  initialBudgetEntries,
  goalMarkers,
}: {
  initialEvents: CalendarEvent[];
  initialDebts: Debt[];
  initialCategories: CalendarCategory[];
  initialBudgetEntries: BudgetEntry[];
  goalMarkers: { date: string; title: string }[];
}) {
  const [supabase] = useState(() => createClient());
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
  const [debts, setDebts] = useState<Debt[]>(initialDebts);
  const [budgetEntries, setBudgetEntries] = useState<BudgetEntry[]>(initialBudgetEntries);
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState<string | null>(toLocalDateString(now));
  const [view, setView] = useState<"day" | "month" | "year">("day");

  const refresh = useCallback(async () => {
    const [e, d, b] = await Promise.all([getEvents(supabase), getDebts(supabase), getAllEntries(supabase)]);
    setEvents(e);
    setDebts(d);
    setBudgetEntries(b);
  }, [supabase]);

  // Записи вручную из БД + виртуальные платежи по долгам (не хранятся отдельно —
  // источник правды остаётся в разделе «Долги», здесь только отображение).
  const allEvents = useMemo(() => [...events, ...buildDebtPaymentEvents(debts)], [events, debts]);

  function changeMonth(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
    setSelectedDate(null);
  }

  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);

  const monthEvents = useMemo(
    () => expandRecurringEvents(allEvents, monthStart, monthEnd),
    [allEvents, month, year]
  );

  const eventsByDate = useMemo(() => {
    const map: Record<string, ExpandedEvent[]> = {};
    for (const e of monthEvents) {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    }
    return map;
  }, [monthEvents]);

  const today = new Date();
  const isCurrentMonth = today.getMonth() + 1 === month && today.getFullYear() === year;

  // "Факт" по доходу — даты уже наступили в этом месяце, "прогноз" — ещё впереди.
  // Расход теперь считается не по событиям календаря, а из Бюджета: если по категории
  // внесён факт — берём факт, если факт пуст (0) — берём план. Так расход отражает
  // реальные категории трат (еда, развлечения и т.п.), а не только крупные события.
  const summary = useMemo(() => {
    let incomeFact = 0, incomeForecast = 0;
    for (const e of monthEvents) {
      if (e.amount <= 0) continue;
      const isPast = isCurrentMonth ? parseLocalDate(e.date) <= today : monthEnd < today;
      if (isPast) incomeFact += e.amount; else incomeForecast += e.amount;
    }

    const monthBudgetEntries = budgetEntries.filter((e) => e.month === month && e.year === year);
    let expenseFact = 0, expenseForecast = 0;
    for (const e of monthBudgetEntries) {
      if (e.actual > 0) expenseFact += e.actual;
      else expenseForecast += e.planned;
    }

    return { incomeFact, incomeForecast, expenseFact: -expenseFact, expenseForecast: -expenseForecast };
  }, [monthEvents, budgetEntries, month, year, isCurrentMonth]);

  const goalMarkersByDate = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const m of goalMarkers) {
      if (!map[m.date]) map[m.date] = [];
      map[m.date].push(m.title);
    }
    return map;
  }, [goalMarkers]);

  const selectedEvents = selectedDate ? eventsByDate[selectedDate] || [] : [];
  const selectedGoals = selectedDate ? goalMarkersByDate[selectedDate] || [] : [];

  const yearsList = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() + 1]);
    for (const e of allEvents) years.add(parseLocalDate(e.date).getFullYear());
    for (const e of budgetEntries) years.add(e.year);
    return Array.from(years).sort((a, b) => a - b);
  }, [allEvents, budgetEntries]);

  return (
    <div>
      <CalendarCategoryManager initialCategories={initialCategories} />

      <NewEventForm onCreated={refresh} />

      <div className="flex items-center gap-1 mb-4">
        {([
          { value: "day", label: "По дням" },
          { value: "month", label: "По месяцам" },
          { value: "year", label: "По годам" },
        ] as const).map((tab) => (
          <button
            key={tab.value}
            onClick={() => setView(tab.value)}
            className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
              view === tab.value
                ? "bg-bg-raised text-text-primary"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view !== "year" && (
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" onClick={() => (view === "month" ? setYear((y) => y - 1) : changeMonth(-1))}>
            ←
          </Button>
          <div className="text-sm text-text-primary w-40 text-center">
            {view === "day" ? `${MONTH_NAMES[month - 1]} ${year}` : year}
          </div>
          <Button variant="ghost" onClick={() => (view === "month" ? setYear((y) => y + 1) : changeMonth(1))}>
            →
          </Button>
        </div>
      )}

      {view === "year" && (
        <YearsOverview
          years={yearsList}
          events={allEvents}
          budgetEntries={budgetEntries}
          onSelectYear={(y) => {
            setYear(y);
            setView("month");
          }}
        />
      )}

      {view === "month" && (
        <MonthsOfYearOverview
          year={year}
          events={allEvents}
          budgetEntries={budgetEntries}
          onSelectMonth={(m) => {
            setMonth(m);
            setView("day");
          }}
        />
      )}

      {view === "day" && (
        <>
      <div className="mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-2">
          <MetricCard
            label={isCurrentMonth ? "Доход (факт)" : "Доход"}
            value={`${summary.incomeFact.toLocaleString("ru-RU")} ₽`}
            tone="success"
          />
          {isCurrentMonth && (
            <MetricCard
              label="Доход (прогноз)"
              value={`+${summary.incomeForecast.toLocaleString("ru-RU")} ₽`}
            />
          )}
          <MetricCard
            label="Расход (факт по бюджету)"
            value={`${summary.expenseFact.toLocaleString("ru-RU")} ₽`}
            tone="danger"
          />
          <MetricCard
            label="Расход (план, не факт)"
            value={`${summary.expenseForecast.toLocaleString("ru-RU")} ₽`}
          />
        </div>
        {budgetEntries.filter((e) => e.month === month && e.year === year).length === 0 && (
          <div className="text-xs text-text-muted">
            За {MONTH_NAMES[month - 1].toLowerCase()} нет данных в «Бюджете» — расход показан как 0.
            Заполните план/факт в разделе «Бюджет», чтобы здесь появились реальные цифры.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <Card>
          <MonthCalendarGrid
            month={month}
            year={year}
            eventsByDate={eventsByDate}
            goalMarkersByDate={goalMarkersByDate}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
        </Card>

        <Card>
          <div className="text-sm font-medium text-text-primary mb-3">
            {selectedDate
              ? parseLocalDate(selectedDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })
              : "Выберите день"}
          </div>
          {selectedEvents.length === 0 ? (
            <div className="text-sm text-text-muted">Событий нет</div>
          ) : (
            selectedEvents.map((e) => (
              <EventRow key={e.id} event={e} sourceId={e.sourceId} onChange={refresh} />
            ))
          )}
          {selectedGoals.length > 0 && (
            <div className="mt-3 pt-3 border-t border-border text-xs text-accent">
              🎯 Прогноз цели: {selectedGoals.join(", ")}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <div className="text-sm font-medium text-text-primary mb-3">Все записи</div>
        {allEvents.length === 0 ? (
          <div className="text-sm text-text-muted py-2">Пока пусто.</div>
        ) : (
          allEvents.map((e) => <EventRow key={e.id} event={e} sourceId={e.id} onChange={refresh} />)
        )}
      </Card>
        </>
      )}
    </div>
  );
}
