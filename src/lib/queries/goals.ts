import type { SupabaseClient } from "@supabase/supabase-js";
import type { Goal, GoalHorizon } from "@/lib/types";

function mapGoal(row: any): Goal {
  return {
    id: row.id,
    title: row.title,
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount),
    targetDate: row.target_date,
    horizon: row.horizon,
  };
}

export async function getGoals(supabase: SupabaseClient): Promise<Goal[]> {
  const { data, error } = await supabase.from("goals").select("*").order("created_at", { ascending: true });
  if (error) throw new Error(`Не удалось загрузить цели: ${error.message}`);
  return (data ?? []).map(mapGoal);
}

export async function getGoalDebtLinks(supabase: SupabaseClient): Promise<Record<string, string[]>> {
  const { data, error } = await supabase.from("goal_debts").select("goal_id, debt_id");
  if (error) throw new Error(`Не удалось загрузить связи целей с долгами: ${error.message}`);
  const map: Record<string, string[]> = {};
  for (const row of data ?? []) {
    if (!map[row.goal_id]) map[row.goal_id] = [];
    map[row.goal_id].push(row.debt_id);
  }
  return map;
}

export interface GoalInput {
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  horizon: GoalHorizon;
  linkedDebtIds: string[];
}

export async function createGoal(supabase: SupabaseClient, input: GoalInput): Promise<Goal> {
  const { data, error } = await supabase
    .from("goals")
    .insert({
      title: input.title,
      target_amount: input.targetAmount,
      current_amount: input.currentAmount,
      target_date: input.targetDate || null,
      horizon: input.horizon,
    })
    .select()
    .single();
  if (error) throw new Error(`Не удалось создать цель: ${error.message}`);

  if (input.linkedDebtIds.length > 0) {
    const { error: linkErr } = await supabase
      .from("goal_debts")
      .insert(input.linkedDebtIds.map((debtId) => ({ goal_id: data.id, debt_id: debtId })));
    if (linkErr) throw new Error(`Не удалось привязать долги к цели: ${linkErr.message}`);
  }

  return mapGoal(data);
}

/** Полное редактирование цели (открывается по клику на карточку). */
export async function updateGoal(
  supabase: SupabaseClient,
  id: string,
  input: { title: string; targetAmount: number; targetDate?: string; horizon: GoalHorizon }
): Promise<void> {
  const { error } = await supabase
    .from("goals")
    .update({
      title: input.title,
      target_amount: input.targetAmount,
      target_date: input.targetDate || null,
      horizon: input.horizon,
    })
    .eq("id", id);
  if (error) throw new Error(`Не удалось обновить цель: ${error.message}`);
}

/** Только горизонт — используется при перетаскивании карточки между колонками доски. */
export async function updateGoalHorizon(supabase: SupabaseClient, id: string, horizon: GoalHorizon): Promise<void> {
  const { error } = await supabase.from("goals").update({ horizon }).eq("id", id);
  if (error) throw new Error(`Не удалось переместить цель: ${error.message}`);
}

export async function updateGoalProgress(supabase: SupabaseClient, id: string, currentAmount: number): Promise<void> {
  const { error } = await supabase.from("goals").update({ current_amount: currentAmount }).eq("id", id);
  if (error) throw new Error(`Не удалось обновить прогресс цели: ${error.message}`);
}

export async function deleteGoal(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) throw new Error(`Не удалось удалить цель: ${error.message}`);
}
