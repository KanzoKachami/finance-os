import type { CalendarEvent } from "@/lib/types";
import { parseLocalDate } from "@/lib/date-utils";

/**
 * ForecastEngine — прогноз остатка денег на N дней вперёд.
 * Это основа для Dashboard, RuleEngine и DecisionEngine.
 */

export interface BalancePoint {
  date: Date;
  balance: number;
  event?: CalendarEvent;
}

export function forecastBalance(
  currentBalance: number,
  events: CalendarEvent[],
  horizonDays: number
): BalancePoint[] {
  const today = new Date();
  const horizon = new Date(today);
  horizon.setDate(horizon.getDate() + horizonDays);

  const relevant = events
    .filter((e) => {
      const d = parseLocalDate(e.date);
      return d >= today && d <= horizon;
    })
    .sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime());

  let balance = currentBalance;
  const points: BalancePoint[] = [{ date: today, balance }];

  for (const event of relevant) {
    // Доходы — положительная сумма, расходы — отрицательная (задаётся при создании события)
    balance += event.amount;
    points.push({ date: parseLocalDate(event.date), balance, event });
  }

  return points;
}

export function lowestPointInHorizon(points: BalancePoint[]): BalancePoint {
  return points.reduce((min, p) => (p.balance < min.balance ? p : min), points[0]);
}
