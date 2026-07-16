import type { Checkin } from "@/lib/queries/checkins";
import { parseLocalDate } from "@/lib/date-utils";
import { knownNetFlow } from "./calendar-engine";
import type { CalendarEvent } from "@/lib/types";

/**
 * BurnRateEngine — считает реальный дневной темп изменения баланса
 * по истории чек-инов, а не по плану. Это то, что позволяет системе
 * "корректировать курс в моменте", а не просто держать статичный прогноз.
 *
 * Вычитает известные из Календаря движения денег (зарплата, ипотека и т.п.)
 * за тот же период — темп отражает именно фоновые/незапланированные траты.
 */

export interface BurnRateResult {
  dailyRate: number; // отрицательное = тратите быстрее, чем зарабатываете
  windowDays: number;
  sampleSize: number;
  confidence: "low" | "medium" | "high";
}

const PREFERRED_WINDOW_DAYS = 14;

export function computeBurnRate(
  checkins: Checkin[],
  knownNetFlowInWindow: number = 0
): BurnRateResult | null {
  if (checkins.length < 2) return null;

  const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - PREFERRED_WINDOW_DAYS);

  let windowed = sorted.filter((c) => parseLocalDate(c.date) >= cutoff);
  if (windowed.length < 2) windowed = sorted; // недостаточно свежих данных — берём всю историю

  const first = windowed[0];
  const last = windowed[windowed.length - 1];
  const days = Math.max(
    1,
    Math.round((parseLocalDate(last.date).getTime() - parseLocalDate(first.date).getTime()) / 86400000)
  );

  const rawDelta = last.totalBalance - first.totalBalance;
  const unexplainedDelta = rawDelta - knownNetFlowInWindow;
  const dailyRate = unexplainedDelta / days;

  const confidence: BurnRateResult["confidence"] =
    windowed.length >= 7 ? "high" : windowed.length >= 3 ? "medium" : "low";

  return { dailyRate, windowDays: days, sampleSize: windowed.length, confidence };
}

/** Прогноз баланса вперёд на основе реального темпа, а не плана. */
export function projectForward(currentBalance: number, burnRate: BurnRateResult, daysAhead: number): number {
  return currentBalance + burnRate.dailyRate * daysAhead;
}

/** Через сколько дней подушка будет исчерпана при текущем темпе (если темп отрицательный). */
export function daysUntilCushionBreach(
  currentBalance: number,
  safetyCushionTarget: number,
  burnRate: BurnRateResult
): number | null {
  if (burnRate.dailyRate >= 0) return null; // темп неотрицательный — подушке ничего не грозит от темпа
  const gap = currentBalance - safetyCushionTarget;
  if (gap <= 0) return 0; // уже ниже подушки
  return Math.ceil(gap / Math.abs(burnRate.dailyRate));
}

/** Через сколько дней подушка БУДЕТ СОБРАНА при текущем темпе накопления (обратная функция). */
export function daysUntilCushionAchieved(
  currentBalance: number,
  safetyCushionTarget: number,
  burnRate: BurnRateResult
): number | null {
  if (currentBalance >= safetyCushionTarget) return 0; // уже собрана
  if (burnRate.dailyRate <= 0) return null; // при текущем темпе не соберётся никогда
  const gap = safetyCushionTarget - currentBalance;
  return Math.ceil(gap / burnRate.dailyRate);
}

export interface MonthlyActualSpend {
  totalSpend: number; // положительное число — сколько реально потрачено (не объяснено календарём)
  sampleSize: number;
}

/**
 * Реальный факт трат ЗА КОНКРЕТНЫЙ МЕСЯЦ по чек-инам — не по скользящему окну,
 * как BurnRate, а строго в границах календарного месяца. Нужен как сверочная
 * цифра для раздела «Бюджет»: приложение не ведёт учёт по категориям, но общую
 * сумму реальных трат за месяц целиком показать может — из разницы баланса.
 */
export function computeMonthlyActualSpend(
  checkins: Checkin[],
  events: CalendarEvent[],
  month: number,
  year: number
): MonthlyActualSpend | null {
  const inMonth = checkins.filter((c) => {
    const d = parseLocalDate(c.date);
    return d.getFullYear() === year && d.getMonth() + 1 === month;
  });
  if (inMonth.length < 2) return null;

  const sorted = [...inMonth].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const rawDelta = last.totalBalance - first.totalBalance;
  const netFlow = knownNetFlow(events, parseLocalDate(first.date), parseLocalDate(last.date));
  const unexplainedDelta = rawDelta - netFlow;

  return { totalSpend: -unexplainedDelta, sampleSize: sorted.length };
}
