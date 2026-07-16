import type { BudgetEntry, CalendarEvent } from "@/lib/types";
import { expandRecurringEvents } from "@/engine/calendar-engine";

/** Доход за конкретный месяц — из событий Календаря (зарплата, бонусы). */
export function computeMonthIncome(events: CalendarEvent[], month: number, year: number): number {
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59);
  const monthEvents = expandRecurringEvents(events, monthStart, monthEnd);
  return monthEvents.filter((e) => e.amount > 0).reduce((sum, e) => sum + e.amount, 0);
}

/** Расход за конкретный месяц — из Бюджета: факт, если заполнен, иначе план. */
export function computeMonthExpense(entries: BudgetEntry[], month: number, year: number): number {
  return entries
    .filter((e) => e.month === month && e.year === year)
    .reduce((sum, e) => sum + (e.actual > 0 ? e.actual : e.planned), 0);
}
