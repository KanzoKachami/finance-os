import type { BudgetEntry, CalendarEvent, Debt, Payment } from "@/lib/types";
import type { BurnRateResult } from "./burn-rate-engine";
import { knownNetFlow } from "./calendar-engine";
import { parseLocalDate } from "@/lib/date-utils";

/**
 * AnalyticsEngine — все ряды для графиков строятся только из данных,
 * которые у нас реально есть в истории (даты открытия долгов, платежи,
 * чек-ины, календарь). Там, где истории физически нет (например, стоимость
 * активов — храним только текущий снимок), график не рисуется как выдумка,
 * а показывается честный текущий срез.
 */

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export interface DebtHistoryPoint {
  monthLabel: string;
  totalRemaining: number;
}

/** Реконструирует общий остаток долга по месяцам: принципал минус платежи, накопленные к этому месяцу. */
export function buildDebtHistory(debts: Debt[], payments: Payment[]): DebtHistoryPoint[] {
  if (debts.length === 0) return [];

  const earliestOpen = debts.reduce(
    (min, d) => (parseLocalDate(d.openedAt) < min ? parseLocalDate(d.openedAt) : min),
    parseLocalDate(debts[0].openedAt)
  );
  const now = new Date();
  const points: DebtHistoryPoint[] = [];

  let cursor = new Date(earliestOpen.getFullYear(), earliestOpen.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 1);

  while (cursor <= end) {
    const snapshotDate = addMonths(cursor, 1); // конец месяца = начало следующего
    let totalRemaining = 0;

    for (const debt of debts) {
      if (parseLocalDate(debt.openedAt) >= snapshotDate) continue;
      const paidByThen = payments
        .filter((p) => p.debtId === debt.id && parseLocalDate(p.paidAt) < snapshotDate)
        .reduce((sum, p) => sum + p.amount, 0);
      totalRemaining += Math.max(0, debt.principal - paidByThen);
    }

    points.push({
      monthLabel: cursor.toLocaleDateString("ru-RU", { month: "short", year: "2-digit" }),
      totalRemaining,
    });
    cursor = addMonths(cursor, 1);
  }

  return points;
}

export interface BudgetMonthPoint {
  monthLabel: string;
  planned: number;
  actual: number;
}

export function buildBudgetHistory(entries: BudgetEntry[], monthsBack = 6): BudgetMonthPoint[] {
  const grouped = new Map<string, { planned: number; actual: number; year: number; month: number }>();

  for (const e of entries) {
    const key = `${e.year}-${e.month}`;
    const existing = grouped.get(key) || { planned: 0, actual: 0, year: e.year, month: e.month };
    existing.planned += e.planned;
    existing.actual += e.actual;
    grouped.set(key, existing);
  }

  const sorted = Array.from(grouped.values()).sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month
  );

  return sorted.slice(-monthsBack).map((g) => ({
    monthLabel: new Date(g.year, g.month - 1, 1).toLocaleDateString("ru-RU", { month: "short", year: "2-digit" }),
    planned: g.planned,
    actual: g.actual,
  }));
}

export interface ForecastPoint {
  monthLabel: string;
  balance: number;
}

/** Прогноз вперёд: текущий баланс + реальный темп трат + известные события календаря. */
export function projectForwardMonthly(
  currentBalance: number,
  events: CalendarEvent[],
  burnRate: BurnRateResult | null,
  monthsAhead: number
): ForecastPoint[] {
  const points: ForecastPoint[] = [];
  const today = new Date();
  let balance = currentBalance;
  let cursor = today;

  points.push({ monthLabel: "Сейчас", balance });

  for (let m = 1; m <= monthsAhead; m++) {
    const nextCursor = addMonths(today, m);
    const daysInStep = Math.round((nextCursor.getTime() - cursor.getTime()) / 86400000);
    const burnComponent = (burnRate?.dailyRate ?? 0) * daysInStep;
    const eventsComponent = knownNetFlow(events, cursor, nextCursor);
    balance = balance + burnComponent + eventsComponent;
    points.push({
      monthLabel: nextCursor.toLocaleDateString("ru-RU", { month: "short", year: "2-digit" }),
      balance,
    });
    cursor = nextCursor;
  }

  return points;
}

export interface ClosedDebtsSummary {
  count: number;
  totalClosedAmount: number;
  list: Debt[];
}

export function summarizeClosedDebts(debts: Debt[]): ClosedDebtsSummary {
  const closed = debts
    .filter((d) => d.status === "closed")
    .sort((a, b) => {
      const aTime = a.lastPaymentAt ? parseLocalDate(a.lastPaymentAt).getTime() : 0;
      const bTime = b.lastPaymentAt ? parseLocalDate(b.lastPaymentAt).getTime() : 0;
      return bTime - aTime;
    });
  return {
    count: closed.length,
    totalClosedAmount: closed.reduce((sum, d) => sum + d.principal, 0),
    list: closed,
  };
}
