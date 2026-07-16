import { getAssets } from "@/lib/queries/assets";
import { getProfile } from "@/lib/queries/profile";
import { getDebts } from "@/lib/queries/debts";
import { ProfileSettings } from "@/components/assets/profile-settings";
import { AssetsClient } from "@/components/assets/assets-client";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AssetsPage() {
  const supabase = await createClient();
  const [assets, profile, debts] = await Promise.all([
    getAssets(supabase),
    getProfile(supabase),
    getDebts(supabase),
  ]);
  const totalDebt = debts.filter((d) => d.status !== "closed").reduce((s, d) => s + d.remaining, 0);

  return (
    <div className="max-w-3xl">
      <h1 className="text-lg font-medium text-text-primary mb-6">Активы</h1>
      <ProfileSettings profile={profile} />
      <AssetsClient initialAssets={assets} totalDebt={totalDebt} />
    </div>
  );
}
