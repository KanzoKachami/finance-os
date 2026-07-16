import { getDebts, getPayments } from "@/lib/queries/debts";
import { DebtsClient } from "@/components/debts/debts-client";
import { AiBrief } from "@/components/ai/ai-brief";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DebtsPage() {
  const supabase = await createClient();
  const [debts, payments] = await Promise.all([getDebts(supabase), getPayments(supabase)]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Долги</h1>
      <AiBrief section="debts" />
      <DebtsClient initialDebts={debts} initialPayments={payments} />
    </div>
  );
}
