"use client";

import { useState } from "react";
import type { Asset, AssetLiquidity } from "@/lib/types";
import { Button, Input, Select } from "@/components/ui/form";
import { updateAssetValue, updateAssetLiquidity, deleteAsset } from "@/lib/queries/assets";
import { createClient } from "@/lib/supabase/client";

const LIQUIDITY_LABEL: Record<AssetLiquidity, string> = {
  high: "Высокая",
  medium: "Средняя",
  low: "Низкая",
};

export function AssetRow({ asset, onChange }: { asset: Asset; onChange: () => void }) {
  const [supabase] = useState(() => createClient());
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(asset.value));
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    setBusy(true);
    try {
      await updateAssetValue(supabase, asset.id, Number(value) || 0);
      setEditing(false);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function handleLiquidityChange(liquidity: AssetLiquidity) {
    setBusy(true);
    try {
      await updateAssetLiquidity(supabase, asset.id, liquidity);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Удалить «${asset.title}»?`)) return;
    setBusy(true);
    try {
      await deleteAsset(supabase, asset.id);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center justify-between py-2.5 border-b border-border last:border-0 gap-3">
      <div className="text-sm text-text-primary shrink-0">{asset.title}</div>

      <div className="flex items-center gap-2 shrink-0">
        <Select
          value={asset.liquidity}
          onChange={(e) => handleLiquidityChange(e.target.value as AssetLiquidity)}
          disabled={busy}
          className="text-xs py-1 w-32"
        >
          {(Object.keys(LIQUIDITY_LABEL) as AssetLiquidity[]).map((l) => (
            <option key={l} value={l}>
              {LIQUIDITY_LABEL[l]}
            </option>
          ))}
        </Select>

        {editing ? (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-28 text-xs"
            />
            <Button onClick={handleSave} disabled={busy} className="text-xs px-2 py-1">
              ОК
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-sm font-mono tabular-nums text-text-primary whitespace-nowrap">
              {asset.value.toLocaleString("ru-RU")} ₽
            </span>
            <button onClick={() => setEditing(true)} className="text-xs text-text-muted hover:text-text-primary">
              изменить
            </button>
            <button onClick={handleDelete} className="text-xs text-text-muted hover:text-danger">
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
