import { getDebts } from "@/lib/queries/debts";
import { getAssets, sumByLiquidity } from "@/lib/queries/assets";
import { getProfile } from "@/lib/queries/profile";
import { getCheckins } from "@/lib/queries/checkins";
import { getEvents } from "@/lib/queries/calendar";
import { getGoals, getGoalDebtLinks } from "@/lib/queries/goals";
import { computeBurnRate } from "@/engine/burn-rate-engine";
import { knownNetFlow, buildDebtPaymentEvents } from "@/engine/calendar-engine";
import { buildRoadmap } from "@/engine/roadmap-engine";
import { parseLocalDate } from "@/lib/date-utils";
import { RoadmapTimeline } from "@/components/roadmap/timeline";
import { AiBrief } from "@/components/ai/ai-brief";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const supabase = await createClient();
  const [debts, assets, profile, checkins, rawEvents, goals, goalLinks] = await Promise.all([
    getDebts(supabase),
    getAssets(supabase),
    getProfile(supabase),
    getCheckins(supabase),
    getEvents(supabase),
    getGoals(supabase),
    getGoalDebtLinks(supabase),
  ]);

  const currentBalance = sumByLiquidity(assets, ["high"]);
  const activeDebts = debts.filter((d) => d.status !== "closed");
  const allRawEvents = [...rawEvents, ...buildDebtPaymentEvents(activeDebts)];

  let netFlowInCheckinWindow = 0;
  if (checkins.length >= 2) {
    const sorted = [...checkins].sort((a, b) => a.date.localeCompare(b.date));
    netFlowInCheckinWindow = knownNetFlow(allRawEvents, parseLocalDate(sorted[0].date), parseLocalDate(sorted[sorted.length - 1].date));
  }
  const burnRate = computeBurnRate(checkins, netFlowInCheckinWindow);

  const milestones = buildRoadmap({
    debts,
    goals,
    goalLinks,
    currentBalance,
    safetyCushionTarget: profile.safetyCushionTarget,
    burnRate,
  });

  return (
    <div className="max-w-2xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Финансовая карта</h1>
      <AiBrief section="map" />
      <RoadmapTimeline milestones={milestones} />
    </div>
  );
}
