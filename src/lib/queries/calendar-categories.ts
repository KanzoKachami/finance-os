import type { SupabaseClient } from "@supabase/supabase-js";

export interface CalendarCategory {
  id: string;
  name: string;
  sign: 1 | -1;
}

function mapCategory(row: any): CalendarCategory {
  return { id: row.id, name: row.name, sign: row.sign };
}

export async function getCalendarCategories(supabase: SupabaseClient): Promise<CalendarCategory[]> {
  const { data, error } = await supabase.from("calendar_categories").select("*").order("name");
  if (error) throw new Error(`Не удалось загрузить категории: ${error.message}`);
  return (data ?? []).map(mapCategory);
}

export async function createCalendarCategory(
  supabase: SupabaseClient,
  name: string,
  sign: 1 | -1
): Promise<CalendarCategory> {
  const { data, error } = await supabase
    .from("calendar_categories")
    .insert({ name, sign })
    .select()
    .single();
  if (error) throw new Error(`Не удалось создать категорию: ${error.message}`);
  return mapCategory(data);
}

/** Переименование/смена знака категории. Уже созданные события со старым названием не переименовываются автоматически. */
export async function updateCalendarCategory(
  supabase: SupabaseClient,
  id: string,
  input: { name: string; sign: 1 | -1 }
): Promise<void> {
  const { error } = await supabase
    .from("calendar_categories")
    .update({ name: input.name, sign: input.sign })
    .eq("id", id);
  if (error) throw new Error(`Не удалось обновить категорию: ${error.message}`);
}

export async function deleteCalendarCategory(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("calendar_categories").delete().eq("id", id);
  if (error) throw new Error(`Не удалось удалить категорию: ${error.message}`);
}
