import type { SupabaseClient } from "@supabase/supabase-js";
import type { Asset, AssetLiquidity, AssetType } from "@/lib/types";
import { todayLocalDateString } from "@/lib/date-utils";

function mapAsset(row: any): Asset {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    value: Number(row.value),
    valuedAt: row.valued_at,
    liquidity: row.liquidity,
  };
}

export async function getAssets(supabase: SupabaseClient): Promise<Asset[]> {
  const { data, error } = await supabase.from("assets").select("*").order("valued_at", { ascending: false });
  if (error) throw new Error(`Не удалось загрузить активы: ${error.message}`);
  return (data ?? []).map(mapAsset);
}

export async function createAsset(
  supabase: SupabaseClient,
  input: { type: AssetType; title: string; value: number; liquidity: AssetLiquidity }
): Promise<Asset> {
  const { data, error } = await supabase
    .from("assets")
    .insert({
      type: input.type,
      title: input.title,
      value: input.value,
      liquidity: input.liquidity,
      valued_at: todayLocalDateString(),
    })
    .select()
    .single();
  if (error) throw new Error(`Не удалось добавить актив: ${error.message}`);
  return mapAsset(data);
}

export async function updateAssetValue(supabase: SupabaseClient, id: string, value: number): Promise<void> {
  const { error } = await supabase
    .from("assets")
    .update({ value, valued_at: todayLocalDateString() })
    .eq("id", id);
  if (error) throw new Error(`Не удалось обновить актив: ${error.message}`);
}

export async function updateAssetLiquidity(
  supabase: SupabaseClient,
  id: string,
  liquidity: AssetLiquidity
): Promise<void> {
  const { error } = await supabase.from("assets").update({ liquidity }).eq("id", id);
  if (error) throw new Error(`Не удалось обновить ликвидность: ${error.message}`);
}

export async function deleteAsset(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("assets").delete().eq("id", id);
  if (error) throw new Error(`Не удалось удалить актив: ${error.message}`);
}

/** "Деньги сейчас" — сумма активов с заданным уровнем ликвидности (явно указанным пользователем). */
export function sumByLiquidity(assets: Asset[], levels: AssetLiquidity[]): number {
  return assets.filter((a) => levels.includes(a.liquidity)).reduce((sum, a) => sum + a.value, 0);
}
