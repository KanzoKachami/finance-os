"use client";

import { useState } from "react";
import type { BudgetCategory, BudgetCategoryGroup, BudgetEntry } from "@/lib/types";
import { Input, Select } from "@/components/ui/form";
import { upsertEntry, deleteCategory, updateCategoryGroup } from "@/lib/queries/budget";
import { createClient } from "@/lib/supabase/client";

const GROUP_LABEL: Record<BudgetCategoryGroup, string> = {
  mandatory: "Обязательный",
  planned: "Запланированный",
  variable: "Переменный",
  reserve: "Резерв",
};

export function BudgetRow({
  category,
  entry,
  month,
  year,
  onChange,
}: {
  category: BudgetCategory;
  entry: BudgetEntry | undefined;
  month: number;
  year: number;
  onChange: () => void;
}) {
  const [supabase] = useState(() => createClient());
  const [planned, setPlanned] = useState(String(entry?.planned ?? ""));
  const [actual, setActual] = useState(String(entry?.actual ?? ""));
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const diff = (Number(planned) || 0) - (Number(actual) || 0);

  async function handleSave() {
    setBusy(true);
    try {
      await upsertEntry(supabase, {
        categoryId: category.id,
        month,
        year,
        planned: Number(planned) || 0,
        actual: Number(actual) || 0,
      });
      setDirty(false);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении");
    } finally {
      setBusy(false);
    }
  }

  async function handleGroupChange(group: BudgetCategoryGroup) {
    setBusy(true);
    try {
      await updateCategoryGroup(supabase, category.id, group);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCategory() {
    if (!confirm(`Удалить категорию «${category.name}»? Удалятся и все данные по ней за все месяцы.`)) return;
    setBusy(true);
    try {
      await deleteCategory(supabase, category.id);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при удалении");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-12 gap-2 items-center py-2 border-b border-border last:border-0 text-sm">
      <div className="col-span-3 text-text-primary">{category.name}</div>
      <div className="col-span-2">
        <Input
          type="number"
          value={planned}
          placeholder="план"
          onChange={(e) => {
            setPlanned(e.target.value);
            setDirty(true);
          }}
          className="text-xs"
        />
      </div>
      <div className="col-span-2">
        <Input
          type="number"
          value={actual}
          placeholder="факт"
          onChange={(e) => {
            setActual(e.target.value);
            setDirty(true);
          }}
          className="text-xs"
        />
      </div>
      <div className={`col-span-2 font-mono text-xs ${diff < 0 ? "text-danger" : "text-text-muted"}`}>
        {diff >= 0 ? "+" : ""}
        {diff.toLocaleString("ru-RU")} ₽
      </div>
      <div className="col-span-2">
        <Select
          value={category.group}
          onChange={(e) => handleGroupChange(e.target.value as BudgetCategoryGroup)}
          disabled={busy}
          className="text-xs py-1"
        >
          {(Object.keys(GROUP_LABEL) as BudgetCategoryGroup[]).map((g) => (
            <option key={g} value={g}>
              {GROUP_LABEL[g]}
            </option>
          ))}
        </Select>
      </div>
      <div className="col-span-1 flex justify-end gap-2">
        {dirty && (
          <button onClick={handleSave} disabled={busy} className="text-xs text-accent">
            ОК
          </button>
        )}
        <button onClick={handleDeleteCategory} className="text-xs text-text-muted hover:text-danger">
          ✕
        </button>
      </div>
    </div>
  );
}
