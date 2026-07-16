import type { SupabaseClient } from "@supabase/supabase-js";

export interface AiQueryLogEntry {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
}

export async function logAiQuery(
  supabase: SupabaseClient,
  question: string,
  answer: string,
  snapshotUsed: unknown
): Promise<void> {
  const { error } = await supabase.from("ai_query_log").insert({
    question,
    answer,
    snapshot_used: snapshotUsed,
  });
  // Не блокируем ответ пользователю, если лог не записался — это вспомогательная история, а не критичная функция
  if (error) console.error("Не удалось записать историю AI-ассистента:", error.message);
}

export async function getAiQueryHistory(supabase: SupabaseClient, limit = 30): Promise<AiQueryLogEntry[]> {
  const { data, error } = await supabase
    .from("ai_query_log")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`Не удалось загрузить историю: ${error.message}`);
  return (data ?? []).map((r: any) => ({
    id: r.id,
    question: r.question,
    answer: r.answer,
    createdAt: r.created_at,
  }));
}
