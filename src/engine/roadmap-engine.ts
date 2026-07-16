import type { Debt, Goal } from "@/lib/types";
import { estimateClosingDate } from "./debt-engine";
import { computeGoalProgress } from "./goal-engine";
import { daysUntilCushionAchieved, type BurnRateResult } from "./burn-rate-engine";

/**
 * RoadmapEngine — собирает прогнозные даты в одну хронологическую линию.
 * По просьбе пользователя карта строится ТОЛЬКО на целях (плюс подушка
 * и финальная веха "финансовая свобода") — без отдельных точек по долгам
 * без цели и без событий Календаря, чтобы не превращать карту в дублирующий
 * список Календаря/Долгов, а показывать только то, к чему осознанно идёте.
 *
 * Долги всё равно участвуют в расчёте — но только через цели, к которым они
 * привязаны (дата цели = дата закрытия долга), и через веху "финансовая
 * свобода" (для неё нужно знать, когда закроются вообще все активные долги,
 * даже если на них нет отдельной цели).
 */

export type MilestoneType = "goal" | "cushion" | "freedom";

export interface Milestone {
  date: Date;
  type: MilestoneType;
  title: string;
  detail?: string;
}

export function buildRoadmap(params: {
  debts: Debt[];
  goals: Goal[];
  goalLinks: Record<string, string[]>;
  currentBalance: number;
  safetyCushionTarget: number;
  burnRate: BurnRateResult | null;
}): Milestone[] {
  const { debts, goals, goalLinks, currentBalance, safetyCushionTarget, burnRate } = params;
  const milestones: Milestone[] = [];
  const activeDebts = debts.filter((d) => d.status !== "closed");

  // Долги считаются "закрываемыми" только для внутреннего расчёта вехи
  // "финансовая свобода" — отдельными точками на карте больше не показываются.
  const debtCloseDates = activeDebts
    .map((d) => estimateClosingDate(d))
    .filter((d): d is Date => d !== null);

  // Подушка — дата, когда будет собрана (или уже собрана)
  let cushionDate: Date | null = null;
  if (currentBalance < safetyCushionTarget && burnRate) {
    const days = daysUntilCushionAchieved(currentBalance, safetyCushionTarget, burnRate);
    if (days !== null && days > 0) {
      cushionDate = new Date();
      cushionDate.setDate(cushionDate.getDate() + days);
      milestones.push({
        date: cushionDate,
        type: "cushion",
        title: "Подушка безопасности собрана",
        detail: `Цель: ${safetyCushionTarget.toLocaleString("ru-RU")} ₽, при текущем темпе накопления`,
      });
    }
  }

  // Цели — единственный источник точек на карте (кроме подушки/вехи).
  // Дата цели: своя (targetDate) или через привязанный долг, с фолбэком
  // на свою дату, если долг не даёт посчитать (см. GoalEngine).
  for (const g of goals) {
    const linkedDebts = debts.filter((d) => (goalLinks[g.id] || []).includes(d.id));
    const progress = computeGoalProgress(g, linkedDebts);
    if (progress.forecastDate && progress.percent < 100) {
      milestones.push({
        date: progress.forecastDate,
        type: "goal",
        title: `Цель: «${g.title}»`,
        detail: `сейчас ${Math.round(progress.percent)}%`,
      });
    }
  }

  // Финансовая свобода — момент, когда закрыты ВСЕ активные долги И собрана подушка.
  // Показываем только если обе даты вообще прогнозируемы (иначе веха была бы враньём).
  const allDebtsResolvable = activeDebts.length === 0 || debtCloseDates.length === activeDebts.length;
  const cushionResolved = currentBalance >= safetyCushionTarget || cushionDate !== null;
  if (allDebtsResolvable && cushionResolved) {
    const candidateDates = [...debtCloseDates, ...(cushionDate ? [cushionDate] : [])];
    const freedomDate = candidateDates.length > 0 ? new Date(Math.max(...candidateDates.map((d) => d.getTime()))) : new Date();
    milestones.push({
      date: freedomDate,
      type: "freedom",
      title: "Финансовая свобода",
      detail: "все долги закрыты и подушка собрана",
    });
  }

  return milestones.sort((a, b) => a.date.getTime() - b.date.getTime());
}
