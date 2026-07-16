import type { SupabaseClient } from "@supabase/supabase-js";
import { todayLocalDateString } from "@/lib/date-utils";

export interface Checkin {
  date: string;
  totalBalance: number;
}

export async function getCheckins(supabase: SupabaseClient, limit = 90): Promise<Checkin[]> {
  const { data, error } = await supabase
    .from("daily_checkins")
    .select("*")
    .order("date", { ascending: true })
    .limit(limit);
  if (error) throw new Error(`Не удалось загрузить чек-ины: ${error.message}`);
  return (data ?? []).map((r: any) => ({ date: r.date, totalBalance: Number(r.total_balance) }));
}

export async function upsertTodayCheckin(supabase: SupabaseClient, totalBalance: number): Promise<void> {
  const today = todayLocalDateString();
  const { error } = await supabase
    .from("daily_checkins")
    .upsert({ date: today, total_balance: totalBalance }, { onConflict: "date" });
  if (error) throw new Error(`Не удалось сохранить чек-ин: ${error.message}`);
}
