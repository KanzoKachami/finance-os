import type { SupabaseClient } from "@supabase/supabase-js";
import type { BudgetCategory, BudgetCategoryGroup, BudgetEntry } from "@/lib/types";

// Разумные значения по умолчанию для стандартного набора; остальное — variable,
// пользователь может перегруппировать любую категорию в любой момент.
const STANDARD_CATEGORIES: { name: string; group: BudgetCategoryGroup }[] = [
  { name: "Семья", group: "variable" },
  { name: "Еда", group: "variable" },
  { name: "Авто", group: "variable" },
  { name: "Путешествия", group: "planned" },
  { name: "Ремонт", group: "planned" },
  { name: "Здоровье", group: "mandatory" },
  { name: "Ребёнок", group: "variable" },
  { name: "Развлечения", group: "variable" },
  { name: "Подарки", group: "planned" },
  { name: "Дом", group: "mandatory" },
  { name: "Работа", group: "variable" },
  { name: "Инвестиции", group: "reserve" },
  { name: "Прочее", group: "variable" },
];

function mapCategory(row: any): BudgetCategory {
  return { id: row.id, name: row.name, group: row.category_group };
}

function mapEntry(row: any): BudgetEntry {
  return {
    id: row.id,
    categoryId: row.category_id,
    month: row.month,
    year: row.year,
    planned: Number(row.planned),
    actual: Number(row.actual),
  };
}

export async function getCategories(supabase: SupabaseClient): Promise<BudgetCategory[]> {
  const { data, error } = await supabase.from("budget_categories").select("*").order("name");
  if (error) throw new Error(`Не удалось загрузить категории: ${error.message}`);
  return (data ?? []).map(mapCategory);
}

export async function seedStandardCategories(supabase: SupabaseClient, existing: BudgetCategory[]): Promise<void> {
  const existingNames = new Set(existing.map((c) => c.name));
  const toCreate = STANDARD_CATEGORIES.filter((c) => !existingNames.has(c.name));
  if (toCreate.length === 0) return;
  const { error } = await supabase
    .from("budget_categories")
    .insert(toCreate.map((c) => ({ name: c.name, category_group: c.group })));
  if (error) throw new Error(`Не удалось создать категории: ${error.message}`);
}

export async function createCategory(
  supabase: SupabaseClient,
  name: string,
  group: BudgetCategoryGroup
): Promise<BudgetCategory> {
  const { data, error } = await supabase
    .from("budget_categories")
    .insert({ name, category_group: group })
    .select()
    .single();
  if (error) throw new Error(`Не удалось создать категорию: ${error.message}`);
  return mapCategory(data);
}

export async function updateCategoryGroup(
  supabase: SupabaseClient,
  id: string,
  group: BudgetCategoryGroup
): Promise<void> {
  const { error } = await supabase.from("budget_categories").update({ category_group: group }).eq("id", id);
  if (error) throw new Error(`Не удалось обновить группу категории: ${error.message}`);
}

export async function deleteCategory(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("budget_categories").delete().eq("id", id);
  if (error) throw new Error(`Не удалось удалить категорию: ${error.message}`);
}

export async function getEntries(supabase: SupabaseClient, month: number, year: number): Promise<BudgetEntry[]> {
  const { data, error } = await supabase
    .from("budget_entries")
    .select("*")
    .eq("month", month)
    .eq("year", year);
  if (error) throw new Error(`Не удалось загрузить бюджет: ${error.message}`);
  return (data ?? []).map(mapEntry);
}

/** Вся история бюджета за все месяцы — для графиков в Аналитике. */
export async function getAllEntries(supabase: SupabaseClient): Promise<BudgetEntry[]> {
  const { data, error } = await supabase.from("budget_entries").select("*");
  if (error) throw new Error(`Не удалось загрузить историю бюджета: ${error.message}`);
  return (data ?? []).map(mapEntry);
}

export async function upsertEntry(
  supabase: SupabaseClient,
  params: { categoryId: string; month: number; year: number; planned: number; actual: number }
): Promise<void> {
  const { data: existing } = await supabase
    .from("budget_entries")
    .select("id")
    .eq("category_id", params.categoryId)
    .eq("month", params.month)
    .eq("year", params.year)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("budget_entries")
      .update({ planned: params.planned, actual: params.actual })
      .eq("id", existing.id);
    if (error) throw new Error(`Не удалось обновить бюджет: ${error.message}`);
  } else {
    const { error } = await supabase.from("budget_entries").insert({
      category_id: params.categoryId,
      month: params.month,
      year: params.year,
      planned: params.planned,
      actual: params.actual,
    });
    if (error) throw new Error(`Не удалось сохранить бюджет: ${error.message}`);
  }
}
