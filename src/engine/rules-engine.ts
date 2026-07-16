import type { CalendarEvent, Debt } from "@/lib/types";
import { forecastBalance, lowestPointInHorizon } from "./forecast-engine";
import { parseLocalDate } from "@/lib/date-utils";
import { DEBT_PAYMENT_TYPE } from "./calendar-engine";

/** Подушка ниже безопасного уровня — по умолчанию safetyCushionTarget, заданный пользователем. */
export function isCushionSafe(currentBalance: number, safetyCushionTarget: number): boolean {
  return currentBalance >= safetyCushionTarget;
}

/**
 * Очень упрощённая версия "% финансовой свободы":
 * отношение (подушка + чистые активы) к сумме годовых обязательных расходов.
 * Эта формула — отправная точка, замените на свою трактовку, если ваше
 * определение "свободы" отличается (например, доля пассивного дохода).
 */
export function financialFreedomPercent(
  cushion: number,
  netWorth: number,
  annualMandatoryExpenses: number
): number {
  if (annualMandatoryExpenses <= 0) return 0;
  const covered = cushion + netWorth;
  return Math.min(100, Math.max(0, (covered / annualMandatoryExpenses) * 100));
}

export interface Alert {
  id: string;
  severity: "info" | "warning" | "danger";
  message: string;
}

/** RuleEngine — генерирует человекочитаемые предупреждения на основе прогноза и долгов. */
export function generateAlerts(params: {
  currentBalance: number;
  safetyCushionTarget: number;
  events: CalendarEvent[];
  debts: Debt[];
}): Alert[] {
  const { currentBalance, safetyCushionTarget, events, debts } = params;
  const alerts: Alert[] = [];

  const forecast = forecastBalance(currentBalance, events, 30);
  const lowest = lowestPointInHorizon(forecast);

  if (lowest.balance < 0) {
    alerts.push({
      id: "cash-shortfall",
      severity: "danger",
      message: `Через ${Math.ceil(
        (lowest.date.getTime() - Date.now()) / 86400000
      )} дн. остаток денег уйдёт в минус (${Math.round(lowest.balance).toLocaleString("ru-RU")} ₽).`,
    });
  }

  if (!isCushionSafe(currentBalance, safetyCushionTarget)) {
    alerts.push({
      id: "cushion-low",
      severity: "warning",
      message: `Подушка ниже безопасного уровня: ${Math.round(
        currentBalance
      ).toLocaleString("ru-RU")} ₽ из ${safetyCushionTarget.toLocaleString("ru-RU")} ₽.`,
    });
  }

  // debt_payment исключаем здесь — по ним ниже есть отдельный, более точный алерт
  // напрямую из данных долга (используется и для виртуальных событий из buildDebtPaymentEvents).
  // debt_payment исключаем здесь — по ним ниже есть отдельный, более точный алерт
  // напрямую из данных долга (используется и для виртуальных событий из buildDebtPaymentEvents).
  const upcoming = events
    .filter((e) => e.type !== DEBT_PAYMENT_TYPE)
    .filter((e) => {
      const days = (parseLocalDate(e.date).getTime() - Date.now()) / 86400000;
      return days >= 0 && days <= 7;
    })
    .sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime());

  for (const e of upcoming) {
    const days = Math.ceil((parseLocalDate(e.date).getTime() - Date.now()) / 86400000);
    alerts.push({
      id: `event-${e.id}`,
      severity: "info",
      message: `Через ${days} дн. — ${e.title} (${Math.abs(e.amount).toLocaleString("ru-RU")} ₽).`,
    });
  }

  for (const d of debts) {
    if (!d.nextPaymentDue) continue;
    const days = Math.ceil((parseLocalDate(d.nextPaymentDue).getTime() - Date.now()) / 86400000);
    if (days >= 0 && days <= 5) {
      alerts.push({
        id: `debt-${d.id}`,
        severity: "warning",
        message: `Через ${days} дн. платёж по «${d.title}» (${d.minPayment.toLocaleString("ru-RU")} ₽).`,
      });
    }
  }

  return alerts;
}
