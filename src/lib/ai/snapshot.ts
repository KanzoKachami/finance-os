import type { SupabaseClient } from "@supabase/supabase-js";
import { getDebts, getPayments } from "@/lib/queries/debts";
import { getAssets, sumByLiquidity } from "@/lib/queries/assets";
import { getProfile } from "@/lib/queries/profile";
import { getCheckins } from "@/lib/queries/checkins";
import { getEvents } from "@/lib/queries/calendar";
import { getGoals, getGoalDebtLinks } from "@/lib/queries/goals";
import {
  progressPercent,
  estimateClosingDate,
  estimateRemainingInterest,
  simulateEarlyPayoff,
} from "@/engine/debt-engine";
import { computeBurnRate, daysUntilCushionBreach, type BurnRateResult } from "@/engine/burn-rate-engine";
import { expandRecurringEvents, knownNetFlow, buildDebtPaymentEvents } from "@/engine/calendar-engine";
import { generateAlerts } from "@/engine/rules-engine";
import { computeGoalProgress } from "@/engine/goal-engine";
import { buildRoadmap } from "@/engine/roadmap-engine";
import { toLocalDateString, parseLocalDate } from "@/lib/date-utils";

/**
 * Собирает полный снимок финансового состояния из реальных данных БД,
 * прогнанных через наши engine-функции. И AI Brief, и AI Ассистент
 * используют ТОЛЬКО этот снимок как источник цифр — Gemini лишь
 * формулирует текст вокруг готовых чисел, никогда не считает сама.
 */
export async function buildFinancialSnapshot(supabase: SupabaseClient) {
  const [debts, payments, assets, profile, checkins, rawEvents, goals, goalLinks] = await Promise.all([
    getDebts(supabase),
    getPayments(supabase),
    getAssets(supabase),
    getProfile(supabase),
    getCheckins(supabase),
    getEvents(supabase),
    getGoals(supabase),
    getGoalDebtLinks(supabase),
  ]);

  const activeDebts = debts.filter((d) => d.status !== "closed");
  const closedDebts = debts.filter((d) => d.status === "closed");
  const currentBalance = sumByLiquidity(assets, ["high"]);
  const totalDebt = activeDebts.reduce((s, d) => s + d.remaining, 0);

  const today = new Date();
  const horizon60 = new Date();
  horizon60.setDate(horizon60.getDate() + 60);
  const allRawEvents = [...rawEvents, ...buildDebtPaymentEvents(activeDebts)];
  const upcomingEvents = expandRecurringEvents(allRawEvents, today, horizon60);

  let netFlowInCheckinWindow = 0;
  if (checkins.length >= 2) {
    const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
    netFlowInCheckinWindow = knownNetFlow(allRawEvents, parseLocalDate(sorted[0].date), parseLocalDate(sorted[sorted.length - 1].date));
  }
  const burnRate = computeBurnRate(checkins, netFlowInCheckinWindow);
  const cushionBreachDays = burnRate ? daysUntilCushionBreach(currentBalance, profile.safetyCushionTarget, burnRate) : null;

  const alerts = generateAlerts({
    currentBalance,
    safetyCushionTarget: profile.safetyCushionTarget,
    events: upcomingEvents,
    debts: activeDebts,
  });

  // Для каждого активного долга — все цифры на случай вопроса "а что если закрыть этот сейчас"
  const debtDetails = activeDebts.map((d) => {
    const payoff = simulateEarlyPayoff(d, currentBalance);
    return {
      title: d.title,
      type: d.type,
      remaining: d.remaining,
      interestRate: d.interestRate,
      minPayment: d.minPayment,
      progressPercent: Math.round(progressPercent(d)),
      closingDate: estimateClosingDate(d) ? toLocalDateString(estimateClosingDate(d)!) : null,
      remainingInterest: estimateRemainingInterest(d),
      hasCourtCase: d.hasCourtCase,
      hasEnforcement: d.hasEnforcement,
      comment: d.comment,
      // Сценарий "закрыть сейчас целиком", уже посчитанный DebtEngine
      ifPaidOffNow: {
        balanceAfter: payoff.balanceAfter,
        interestSaved: payoff.interestSaved,
      },
    };
  });

  const goalDetails = goals.map((g) => {
    const linkedDebts = debts.filter((d) => (goalLinks[g.id] || []).includes(d.id));
    const progress = computeGoalProgress(g, linkedDebts);
    return {
      title: g.title,
      horizon: g.horizon,
      percent: Math.round(progress.percent),
      currentAmount: progress.currentAmount,
      targetAmount: progress.targetAmount,
      forecastDate: progress.forecastDate ? toLocalDateString(progress.forecastDate) : null,
    };
  });

  const roadmap = buildRoadmap({
    debts,
    goals,
    goalLinks,
    currentBalance,
    safetyCushionTarget: profile.safetyCushionTarget,
    burnRate,
  }).map((m) => ({ date: toLocalDateString(m.date), type: m.type, title: m.title, detail: m.detail }));

  return {
    currentBalance,
    safetyCushionTarget: profile.safetyCushionTarget,
    monthlyIncome: profile.monthlyIncome,
    totalDebt,
    activeDebtsCount: activeDebts.length,
    closedDebtsCount: closedDebts.length,
    debtDetails,
    burnRate,
    cushionBreachDays,
    upcomingEvents: upcomingEvents.slice(0, 20).map((e) => ({
      date: e.date,
      title: e.title,
      amount: e.amount,
    })),
    goalDetails,
    roadmap,
    alerts: alerts.map((a) => a.message),
  };
}

export type FinancialSnapshot = Awaited<ReturnType<typeof buildFinancialSnapshot>>;

/** Превращает снимок в читаемый текстовый блок для промпта Gemini. */
export function snapshotToPromptText(s: FinancialSnapshot): string {
  const lines: string[] = [];

  lines.push(`Баланс сейчас (ликвидные счета): ${Math.round(s.currentBalance).toLocaleString("ru-RU")} ₽`);
  lines.push(`Целевая подушка: ${s.safetyCushionTarget.toLocaleString("ru-RU")} ₽`);
  lines.push(`Доход в месяц: ${s.monthlyIncome.toLocaleString("ru-RU")} ₽`);
  lines.push(`Общий активный долг: ${Math.round(s.totalDebt).toLocaleString("ru-RU")} ₽ (${s.activeDebtsCount} долгов), закрыто всего: ${s.closedDebtsCount}`);

  if (s.burnRate) {
    lines.push(
      `Реальный темп трат (после вычета известных доходов/платежей): ${Math.round(s.burnRate.dailyRate).toLocaleString("ru-RU")} ₽/день (уверенность: ${s.burnRate.confidence})`
    );
  } else {
    lines.push("Реальный темп трат: недостаточно чек-инов для расчёта.");
  }

  if (s.cushionBreachDays !== null) {
    lines.push(`При текущем темпе подушка будет исчерпана примерно через ${s.cushionBreachDays} дн.`);
  }

  if (s.debtDetails.length > 0) {
    lines.push("\nАктивные долги:");
    for (const d of s.debtDetails) {
      lines.push(
        `- «${d.title}» (${d.type}): остаток ${Math.round(d.remaining).toLocaleString("ru-RU")} ₽, ставка ${d.interestRate}%, мин. платёж ${d.minPayment.toLocaleString("ru-RU")} ₽/мес, прогноз закрытия ${d.closingDate ?? "не покрывается платежом"}, ещё переплата ${d.remainingInterest === Infinity ? "—" : Math.round(d.remainingInterest).toLocaleString("ru-RU") + " ₽"}${d.hasCourtCase ? ", ЕСТЬ СУД" : ""}${d.hasEnforcement ? ", ЕСТЬ ИСПОЛНИТЕЛЬНОЕ ПРОИЗВОДСТВО" : ""}${d.comment ? `, комментарий пользователя: "${d.comment}"` : ""}. Если закрыть целиком сейчас: баланс станет ${Math.round(d.ifPaidOffNow.balanceAfter).toLocaleString("ru-RU")} ₽, экономия на процентах ${d.ifPaidOffNow.interestSaved === Infinity ? "—" : Math.round(d.ifPaidOffNow.interestSaved).toLocaleString("ru-RU") + " ₽"}.`
      );
    }
  }

  if (s.goalDetails.length > 0) {
    lines.push("\nТекущие цели:");
    for (const g of s.goalDetails) {
      lines.push(`- «${g.title}» (горизонт: ${g.horizon}): ${g.percent}%, ${Math.round(g.currentAmount).toLocaleString("ru-RU")} / ${g.targetAmount.toLocaleString("ru-RU")} ₽${g.forecastDate ? `, прогноз: ${g.forecastDate}` : ""}`);
    }
  }

  if (s.upcomingEvents.length > 0) {
    lines.push("\nБлижайшие события календаря (60 дней):");
    for (const e of s.upcomingEvents) {
      lines.push(`- ${e.date}: ${e.title} (${e.amount >= 0 ? "+" : ""}${e.amount.toLocaleString("ru-RU")} ₽)`);
    }
  }

  if (s.roadmap.length > 0) {
    lines.push("\nФинансовая карта (хронология прогнозных дат):");
    for (const m of s.roadmap) {
      lines.push(`- ${m.date}: ${m.title}${m.detail ? ` (${m.detail})` : ""}`);
    }
  }

  if (s.alerts.length > 0) {
    lines.push("\nАктивные предупреждения системы:");
    for (const a of s.alerts) lines.push(`- ${a}`);
  }

  return lines.join("\n");
}
