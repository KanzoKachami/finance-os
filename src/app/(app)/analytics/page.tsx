import { getDebts, getPayments } from "@/lib/queries/debts";
import { getAssets, sumByLiquidity } from "@/lib/queries/assets";
import { getProfile } from "@/lib/queries/profile";
import { getCheckins } from "@/lib/queries/checkins";
import { getEvents } from "@/lib/queries/calendar";
import { getAllEntries } from "@/lib/queries/budget";
import { computeBurnRate } from "@/engine/burn-rate-engine";
import { knownNetFlow } from "@/engine/calendar-engine";
import {
  buildDebtHistory,
  buildBudgetHistory,
  summarizeClosedDebts,
} from "@/engine/analytics-engine";
import { DebtHistoryChart } from "@/components/analytics/debt-history-chart";
import { CushionChart } from "@/components/analytics/cushion-chart";
import { ForecastChart } from "@/components/analytics/forecast-chart";
import { BudgetHistoryChart } from "@/components/analytics/budget-history-chart";
import { NetWorthSnapshot } from "@/components/analytics/net-worth-snapshot";
import { ClosedDebtsList } from "@/components/analytics/closed-debts-list";
import { createClient } from "@/lib/supabase/server";
import { parseLocalDate } from "@/lib/date-utils";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const [debts, payments, assets, profile, checkins, events, budgetEntries] = await Promise.all([
    getDebts(supabase),
    getPayments(supabase),
    getAssets(supabase),
    getProfile(supabase),
    getCheckins(supabase),
    getEvents(supabase),
    getAllEntries(supabase),
  ]);

  const totalAssets = assets.reduce((s, a) => s + a.value, 0);
  const totalDebt = debts.filter((d) => d.status !== "closed").reduce((s, d) => s + d.remaining, 0);
  const currentBalance = sumByLiquidity(assets, ["high"]);

  let netFlowInCheckinWindow = 0;
  if (checkins.length >= 2) {
    const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
    netFlowInCheckinWindow = knownNetFlow(events, parseLocalDate(sorted[0].date), parseLocalDate(sorted[sorted.length - 1].date));
  }
  const burnRate = computeBurnRate(checkins, netFlowInCheckinWindow);

  const debtHistory = buildDebtHistory(debts, payments);
  const budgetHistory = buildBudgetHistory(budgetEntries);
  const closedSummary = summarizeClosedDebts(debts);

  return (
    <div className="max-w-5xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Аналитика</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <NetWorthSnapshot totalAssets={totalAssets} totalDebt={totalDebt} />
        <ClosedDebtsList summary={closedSummary} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <DebtHistoryChart data={debtHistory} />
        <CushionChart checkins={checkins} safetyCushionTarget={profile.safetyCushionTarget} />
      </div>

      <div className="mb-6">
        <ForecastChart currentBalance={currentBalance} events={events} burnRate={burnRate} />
      </div>

      <div>
        <BudgetHistoryChart data={budgetHistory} />
      </div>
    </div>
  );
}
