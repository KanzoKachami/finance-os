import { getEvents } from "@/lib/queries/calendar";
import { getCalendarCategories } from "@/lib/queries/calendar-categories";
import { getGoals, getGoalDebtLinks } from "@/lib/queries/goals";
import { getDebts } from "@/lib/queries/debts";
import { getAllEntries } from "@/lib/queries/budget";
import { computeGoalProgress } from "@/engine/goal-engine";
import { toLocalDateString } from "@/lib/date-utils";
import { CalendarClient } from "@/components/calendar/calendar-client";
import { AiBrief } from "@/components/ai/ai-brief";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const supabase = await createClient();
  const [events, categories, goals, links, debts, budgetEntries] = await Promise.all([
    getEvents(supabase),
    getCalendarCategories(supabase),
    getGoals(supabase),
    getGoalDebtLinks(supabase),
    getDebts(supabase),
    getAllEntries(supabase),
  ]);

  // Дата цели на сетке календаря — лёгкая связка без слияния данных:
  // для целей без привязки к долгу берём заданную targetDate, для
  // привязанных к долгу — прогнозную дату закрытия из GoalEngine.
  const goalMarkers = goals
    .map((g) => {
      const linkedDebts = debts.filter((d) => (links[g.id] || []).includes(d.id));
      const progress = computeGoalProgress(g, linkedDebts);
      const date = progress.forecastDate;
      return date ? { date: toLocalDateString(date), title: g.title } : null;
    })
    .filter((m): m is { date: string; title: string } => m !== null);

  return (
    <div className="max-w-5xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Календарь</h1>
      <AiBrief section="calendar" />
      <CalendarClient
        initialEvents={events}
        initialDebts={debts}
        initialCategories={categories}
        initialBudgetEntries={budgetEntries}
        goalMarkers={goalMarkers}
      />
    </div>
  );
}
