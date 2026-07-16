import { getCategories, getEntries, getAllEntries, seedStandardCategories, createCategory } from "@/lib/queries/budget";
import { createClient } from "@/lib/supabase/server";
import { getEvents } from "@/lib/queries/calendar";
import { getCheckins } from "@/lib/queries/checkins";
import { BudgetClient } from "@/components/budget/budget-client";

export const dynamic = "force-dynamic";

export default async function BudgetPage() {
  const supabase = await createClient();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const [categories, entries, allEntries, events, checkins] = await Promise.all([
    getCategories(supabase),
    getEntries(supabase, month, year),
    getAllEntries(supabase),
    getEvents(supabase),
    getCheckins(supabase),
  ]);

  return (
    <div className="max-w-4xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Бюджет</h1>
      <BudgetClient
        initialCategories={categories}
        initialEntries={entries}
        initialAllEntries={allEntries}
        initialMonth={month}
        initialYear={year}
        events={events}
        checkins={checkins}
      />
    </div>
  );
}
