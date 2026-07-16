import type { CalendarEvent, Debt } from "@/lib/types";
import { simulateEarlyPayoff } from "./debt-engine";
import { isCushionSafe } from "./rules-engine";
import { forecastBalance, lowestPointInHorizon } from "./forecast-engine";

/**
 * DecisionEngine — единственный источник цифр для сценария
 * "что если сделать X сейчас". AI Assistant НЕ считает сам,
 * а только объясняет результат этой функции на естественном языке.
 */

export interface PayoffDecision {
  action: "payoff_debt";
  debtId: string;
  balanceAfter: number;
  cushionSafeAfter: boolean;
  interestSaved: number;
  lowestBalanceNext30Days: number;
  recommendation: "safe" | "risky" | "not_recommended";
}

export function evaluateDebtPayoff(params: {
  debt: Debt;
  currentBalance: number;
  safetyCushionTarget: number;
  events: CalendarEvent[];
}): PayoffDecision {
  const { debt, currentBalance, safetyCushionTarget, events } = params;

  const { balanceAfter, interestSaved } = simulateEarlyPayoff(debt, currentBalance);
  const cushionSafeAfter = isCushionSafe(balanceAfter, safetyCushionTarget);

  const forecastAfter = forecastBalance(balanceAfter, events, 30);
  const lowest = lowestPointInHorizon(forecastAfter);

  let recommendation: PayoffDecision["recommendation"] = "safe";
  if (lowest.balance < 0) recommendation = "not_recommended";
  else if (!cushionSafeAfter) recommendation = "risky";

  return {
    action: "payoff_debt",
    debtId: debt.id,
    balanceAfter,
    cushionSafeAfter,
    interestSaved,
    lowestBalanceNext30Days: lowest.balance,
    recommendation,
  };
}

/** Оценка крупной покупки (машина, отпуск и т.п.) тем же принципом. */
export function evaluatePurchase(params: {
  cost: number;
  currentBalance: number;
  safetyCushionTarget: number;
  events: CalendarEvent[];
}) {
  const { cost, currentBalance, safetyCushionTarget, events } = params;
  const balanceAfter = currentBalance - cost;
  const cushionSafeAfter = isCushionSafe(balanceAfter, safetyCushionTarget);

  const forecastAfter = forecastBalance(balanceAfter, events, 30);
  const lowest = lowestPointInHorizon(forecastAfter);

  let recommendation: PayoffDecision["recommendation"] = "safe";
  if (lowest.balance < 0) recommendation = "not_recommended";
  else if (!cushionSafeAfter) recommendation = "risky";

  return { balanceAfter, cushionSafeAfter, lowestBalanceNext30Days: lowest.balance, recommendation };
}
