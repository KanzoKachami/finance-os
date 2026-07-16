import type { SupabaseClient } from "@supabase/supabase-js";
import type { CalendarEvent } from "@/lib/types";

function mapEvent(row: any): CalendarEvent {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    date: row.date,
    amount: Number(row.amount),
    isRecurring: row.is_recurring,
  };
}

export async function getEvents(supabase: SupabaseClient): Promise<CalendarEvent[]> {
  const { data, error } = await supabase.from("calendar_events").select("*").order("date", { ascending: true });
  if (error) throw new Error(`Не удалось загрузить календарь: ${error.message}`);
  return (data ?? []).map(mapEvent);
}

export interface NewEventInput {
  type: CalendarEvent["type"];
  title: string;
  date: string;
  amount: number;
  isRecurring: boolean;
}

export async function createEvent(supabase: SupabaseClient, input: NewEventInput): Promise<CalendarEvent> {
  const { data, error } = await supabase
    .from("calendar_events")
    .insert({
      type: input.type,
      title: input.title,
      date: input.date,
      amount: input.amount,
      is_recurring: input.isRecurring,
    })
    .select()
    .single();
  if (error) throw new Error(`Не удалось создать событие: ${error.message}`);
  return mapEvent(data);
}

export async function updateEvent(supabase: SupabaseClient, id: string, input: NewEventInput): Promise<void> {
  const { error } = await supabase
    .from("calendar_events")
    .update({
      type: input.type,
      title: input.title,
      date: input.date,
      amount: input.amount,
      is_recurring: input.isRecurring,
    })
    .eq("id", id);
  if (error) throw new Error(`Не удалось обновить событие: ${error.message}`);
}

export async function deleteEvent(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) throw new Error(`Не удалось удалить событие: ${error.message}`);
}
