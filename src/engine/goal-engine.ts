import type { Debt, Goal } from "@/lib/types";
import { estimateClosingDate } from "./debt-engine";
import { parseLocalDate } from "@/lib/date-utils";

/**
 * GoalEngine — если цель привязана к долгам ("Закрыть Озон"), прогресс
 * считается автоматически из состояния этих долгов, а не из ручного числа.
 * Если долгов нет ("Подушка 500000") — прогресс остаётся ручным полем цели.
 */

export interface GoalProgress {
  currentAmount: number;
  targetAmount: number;
  percent: number;
  isDebtLinked: boolean;
  forecastDate: Date | null;
}

export function computeGoalProgress(goal: Goal, linkedDebts: Debt[]): GoalProgress {
  if (linkedDebts.length === 0) {
    return {
      currentAmount: goal.currentAmount,
      targetAmount: goal.targetAmount,
      percent: goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0,
      isDebtLinked: false,
      forecastDate: goal.targetDate ? parseLocalDate(goal.targetDate) : null,
    };
  }

  const targetAmount = linkedDebts.reduce((sum, d) => sum + d.principal, 0);
  const currentAmount = linkedDebts.reduce((sum, d) => sum + (d.principal - d.remaining), 0);

  // Цель достигнута, когда закрыт самый "долгий" из привязанных долгов
  const dates = linkedDebts
    .filter((d) => d.status !== "closed")
    .map((d) => estimateClosingDate(d))
    .filter((d): d is Date => d !== null);
  // Если из долга дату посчитать нельзя (например, не заполнен минимальный платёж),
  // не оставляем карту без даты — используем ту, что пользователь поставил на самой цели.
  const forecastDate =
    dates.length > 0
      ? new Date(Math.max(...dates.map((d) => d.getTime())))
      : goal.targetDate
        ? parseLocalDate(goal.targetDate)
        : null;

  return {
    currentAmount,
    targetAmount,
    percent: targetAmount > 0 ? Math.min(100, (currentAmount / targetAmount) * 100) : 0,
    isDebtLinked: true,
    forecastDate,
  };
}
