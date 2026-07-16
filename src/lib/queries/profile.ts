import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserProfile } from "@/lib/types";

export async function getProfile(supabase: SupabaseClient): Promise<UserProfile> {
  const { data, error } = await supabase.from("user_profile").select("*").limit(1).maybeSingle();
  if (error) throw new Error(`Не удалось загрузить профиль: ${error.message}`);

  if (data) {
    return {
      id: data.id,
      name: data.name,
      monthlyIncome: Number(data.monthly_income),
      safetyCushionTarget: Number(data.safety_cushion_target),
    };
  }

  const { data: created, error: createErr } = await supabase
    .from("user_profile")
    .insert({ name: "Мой профиль", monthly_income: 0, safety_cushion_target: 0 })
    .select()
    .single();
  if (createErr) throw new Error(`Не удалось создать профиль: ${createErr.message}`);

  return {
    id: created.id,
    name: created.name,
    monthlyIncome: Number(created.monthly_income),
    safetyCushionTarget: Number(created.safety_cushion_target),
  };
}

export async function updateProfile(
  supabase: SupabaseClient,
  id: string,
  input: { monthlyIncome: number; safetyCushionTarget: number }
): Promise<void> {
  const { error } = await supabase
    .from("user_profile")
    .update({
      monthly_income: input.monthlyIncome,
      safety_cushion_target: input.safetyCushionTarget,
    })
    .eq("id", id);
  if (error) throw new Error(`Не удалось сохранить профиль: ${error.message}`);
}
