import { MetricCard, Card } from "@/components/ui/card";
import { generateAlerts } from "@/engine/rules-engine";
import type { Alert } from "@/engine/rules-engine";
import { getDebts } from "@/lib/queries/debts";
import { getAssets, sumByLiquidity } from "@/lib/queries/assets";
import { getProfile } from "@/lib/queries/profile";
import { getCheckins } from "@/lib/queries/checkins";
import { getEvents } from "@/lib/queries/calendar";
import { computeBurnRate, daysUntilCushionBreach } from "@/engine/burn-rate-engine";
import { expandRecurringEvents, knownNetFlow, buildDebtPaymentEvents } from "@/engine/calendar-engine";
import { todayLocalDateString, parseLocalDate } from "@/lib/date-utils";
import { DailyCheckin } from "@/components/dashboard/daily-checkin";
import { AiBrief } from "@/components/ai/ai-brief";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function severityColor(severity: Alert["severity"]) {
  return {
    info: "border-l-2 border-l-accent",
    warning: "border-l-2 border-l-warning",
    danger: "border-l-2 border-l-danger",
  }[severity];
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const [debts, assets, profile, checkins, rawEvents] = await Promise.all([
    getDebts(supabase),
    getAssets(supabase),
    getProfile(supabase),
    getCheckins(supabase),
    getEvents(supabase),
  ]);

  const activeDebts = debts.filter((d) => d.status !== "closed");
  const totalDebt = activeDebts.reduce((sum, d) => sum + d.remaining, 0);
  const debtsClosedCount = debts.filter((d) => d.status === "closed").length;

  const currentBalance = sumByLiquidity(assets, ["high"]);
  const safetyCushionTarget = profile.safetyCushionTarget;

  const today = new Date();
  const horizon = new Date();
  horizon.setDate(horizon.getDate() + 30);
  const allRawEvents = [...rawEvents, ...buildDebtPaymentEvents(activeDebts)];
  const upcomingEvents = expandRecurringEvents(allRawEvents, today, horizon);

  const todayStr = todayLocalDateString();
  const alreadyCheckedInToday = checkins.some((c) => c.date === todayStr);

  // Известные плановые движения денег за то же окно, что и чек-ины — чистим темп от зарплатного шума
  let netFlowInCheckinWindow = 0;
  if (checkins.length >= 2) {
    const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
    netFlowInCheckinWindow = knownNetFlow(
      allRawEvents,
      parseLocalDate(sorted[0].date),
      parseLocalDate(sorted[sorted.length - 1].date)
    );
  }
  const burnRate = computeBurnRate(checkins, netFlowInCheckinWindow);

  const alerts = generateAlerts({
    currentBalance,
    safetyCushionTarget,
    events: upcomingEvents,
    debts: activeDebts,
  });

  if (burnRate) {
    const daysLeft = daysUntilCushionBreach(currentBalance, safetyCushionTarget, burnRate);
    if (daysLeft !== null && daysLeft <= 30) {
      alerts.unshift({
        id: "burn-rate-cushion",
        severity: daysLeft <= 7 ? "danger" : "warning",
        message:
          daysLeft === 0
            ? `При текущем темпе (${Math.round(burnRate.dailyRate).toLocaleString("ru-RU")} ₽/день) вы уже ниже целевой подушки.`
            : `При текущем темпе трат (${Math.round(burnRate.dailyRate).toLocaleString("ru-RU")} ₽/день) подушка будет исчерпана примерно через ${daysLeft} дн.`,
      });
    }
  }

  return (
    <div className="max-w-5xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Дашборд</h1>

      <AiBrief section="dashboard" />

      <DailyCheckin suggestedValue={currentBalance} alreadyCheckedInToday={alreadyCheckedInToday} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <MetricCard
          label="Денег сейчас"
          value={`${currentBalance.toLocaleString("ru-RU")} ₽`}
          hint="Сумма ликвидных счетов (раздел «Активы»)"
        />
        <MetricCard
          label="Подушка"
          value={`${currentBalance.toLocaleString("ru-RU")} ₽`}
          hint={`Цель: ${safetyCushionTarget.toLocaleString("ru-RU")} ₽`}
          tone={currentBalance >= safetyCushionTarget ? "success" : "warning"}
        />
        <MetricCard
          label="Реальный темп"
          value={
            burnRate
              ? `${burnRate.dailyRate >= 0 ? "+" : ""}${Math.round(burnRate.dailyRate).toLocaleString("ru-RU")} ₽/день`
              : "нет данных"
          }
          hint={burnRate ? `По ${burnRate.sampleSize} чек-инам за ${burnRate.windowDays} дн.` : "Нужно 2+ чек-ина"}
          tone={burnRate ? (burnRate.dailyRate >= 0 ? "success" : "warning") : "default"}
        />
        <MetricCard
          label="Общий долг"
          value={`${totalDebt.toLocaleString("ru-RU")} ₽`}
          hint={`Активных долгов: ${activeDebts.length}`}
          tone={totalDebt > 0 ? "danger" : "success"}
        />
        <MetricCard label="Закрыто долгов всего" value={`${debtsClosedCount}`} tone="success" />
      </div>

      <Card className="mb-8">
        <div className="text-sm font-medium text-text-primary mb-3">Предупреждения</div>
        {alerts.length === 0 ? (
          <div className="text-sm text-text-muted">
            Пока всё спокойно — нет платежей и рисков в ближайшие 30 дней.
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((a) => (
              <div key={a.id} className={`pl-3 py-1.5 text-sm text-text-secondary ${severityColor(a.severity)}`}>
                {a.message}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="text-sm text-text-muted">
          Заполняйте чек-ин каждый день — чем больше точек, тем точнее «Реальный темп»
          и тем раньше система заметит, если вы начали тратить быстрее обычного.
        </div>
      </Card>
    </div>
  );
}
