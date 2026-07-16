import { getGoals, getGoalDebtLinks } from "@/lib/queries/goals";
import { getDebts } from "@/lib/queries/debts";
import { GoalsClient } from "@/components/goals/goals-client";
import { AiBrief } from "@/components/ai/ai-brief";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const supabase = await createClient();
  const [goals, links, debts] = await Promise.all([
    getGoals(supabase),
    getGoalDebtLinks(supabase),
    getDebts(supabase),
  ]);

  return (
    <div className="max-w-4xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Цели</h1>
      <AiBrief section="goals" />
      <GoalsClient initialGoals={goals} initialLinks={links} debts={debts} />
    </div>
  );
}
