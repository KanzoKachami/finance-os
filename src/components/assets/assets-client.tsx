"use client";

import { useState, useCallback } from "react";
import type { Asset, AssetLiquidity } from "@/lib/types";
import { getAssets, sumByLiquidity } from "@/lib/queries/assets";
import { createClient } from "@/lib/supabase/client";
import { AssetRow } from "@/components/assets/asset-row";
import { NewAssetForm } from "@/components/assets/new-asset-form";
import { MetricCard, Card } from "@/components/ui/card";

const LIQUIDITY_GROUPS: { value: AssetLiquidity; label: string; hint: string }[] = [
  { value: "high", label: "Высокая ликвидность", hint: "Можно превратить в деньги почти мгновенно" },
  { value: "medium", label: "Средняя ликвидность", hint: "Понадобится время или условия (вклад, депозит)" },
  { value: "low", label: "Низкая ликвидность", hint: "Долго или сложно обратить в деньги (авто, недвижимость)" },
];

export function AssetsClient({
  initialAssets,
  totalDebt,
}: {
  initialAssets: Asset[];
  totalDebt: number;
}) {
  const [supabase] = useState(() => createClient());
  const [assets, setAssets] = useState<Asset[]>(initialAssets);

  const refresh = useCallback(async () => {
    setAssets(await getAssets(supabase));
  }, [supabase]);

  const liquidSum = sumByLiquidity(assets, ["high"]);
  const totalAssets = assets.reduce((s, a) => s + a.value, 0);
  const netWorth = totalAssets - totalDebt;

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <MetricCard
          label="Денег сейчас (высокая ликвидность)"
          value={`${liquidSum.toLocaleString("ru-RU")} ₽`}
        />
        <MetricCard label="Всего имущества" value={`${totalAssets.toLocaleString("ru-RU")} ₽`} />
        <MetricCard
          label="Чистый капитал"
          value={`${netWorth.toLocaleString("ru-RU")} ₽`}
          hint="Активы − долги"
          tone={netWorth >= 0 ? "success" : "danger"}
        />
      </div>

      <NewAssetForm onCreated={refresh} />

      {LIQUIDITY_GROUPS.map((group) => {
        const groupAssets = assets.filter((a) => a.liquidity === group.value);
        return (
          <Card key={group.value} className="mb-6">
            <div className="text-sm font-medium text-text-primary mb-0.5">{group.label}</div>
            <div className="text-xs text-text-muted mb-2">{group.hint}</div>
            {groupAssets.length === 0 ? (
              <div className="text-sm text-text-muted py-2">Пока пусто.</div>
            ) : (
              groupAssets.map((a) => <AssetRow key={a.id} asset={a} onChange={refresh} />)
            )}
          </Card>
        );
      })}
    </div>
  );
}
