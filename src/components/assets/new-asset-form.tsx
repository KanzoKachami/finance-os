"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button, Input, Label, Select } from "@/components/ui/form";
import { createAsset } from "@/lib/queries/assets";
import { createClient } from "@/lib/supabase/client";
import type { AssetLiquidity, AssetType } from "@/lib/types";

const TYPE_OPTIONS: { value: AssetType; label: string; suggestedLiquidity: AssetLiquidity }[] = [
  { value: "cash", label: "Наличные", suggestedLiquidity: "high" },
  { value: "card", label: "Карта", suggestedLiquidity: "high" },
  { value: "savings", label: "Накопления", suggestedLiquidity: "medium" },
  { value: "receivable", label: "Дебиторка", suggestedLiquidity: "low" },
  { value: "car", label: "Автомобиль", suggestedLiquidity: "low" },
  { value: "property", label: "Недвижимость", suggestedLiquidity: "low" },
  { value: "other", label: "Прочее имущество", suggestedLiquidity: "low" },
];

const LIQUIDITY_OPTIONS: { value: AssetLiquidity; label: string }[] = [
  { value: "high", label: "Высокая" },
  { value: "medium", label: "Средняя" },
  { value: "low", label: "Низкая" },
];

export function NewAssetForm({ onCreated }: { onCreated: () => void }) {
  const [supabase] = useState(() => createClient());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<AssetType>("card");
  const [liquidity, setLiquidity] = useState<AssetLiquidity>("high");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  function handleTypeChange(newType: AssetType) {
    setType(newType);
    const suggestion = TYPE_OPTIONS.find((o) => o.value === newType)?.suggestedLiquidity;
    if (suggestion) setLiquidity(suggestion);
  }

  async function handleSubmit() {
    if (!title.trim() || !value) {
      alert("Укажите название и сумму");
      return;
    }
    setBusy(true);
    try {
      await createAsset(supabase, { title, type, value: Number(value), liquidity });
      setTitle("");
      setValue("");
      setOpen(false);
      onCreated();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при добавлении");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="mb-6">
        + Добавить счёт или имущество
      </Button>
    );
  }

  return (
    <Card className="mb-6">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <Label>Название</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Напр. Тинькофф Black" />
        </div>
        <div>
          <Label>Тип</Label>
          <Select value={type} onChange={(e) => handleTypeChange(e.target.value as AssetType)}>
            {TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Сумма, ₽</Label>
          <Input type="number" value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
        <div>
          <Label>Ликвидность</Label>
          <Select value={liquidity} onChange={(e) => setLiquidity(e.target.value as AssetLiquidity)}>
            {LIQUIDITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={handleSubmit} disabled={busy}>
          Сохранить
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Отмена
        </Button>
      </div>
    </Card>
  );
}
