"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button, Input, Select } from "@/components/ui/form";
import {
  getCalendarCategories,
  updateCalendarCategory,
  deleteCalendarCategory,
  type CalendarCategory,
} from "@/lib/queries/calendar-categories";
import { createClient } from "@/lib/supabase/client";

function CategoryRow({
  category,
  onChange,
}: {
  category: CalendarCategory;
  onChange: (categories: CalendarCategory[]) => void;
}) {
  const [supabase] = useState(() => createClient());
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [sign, setSign] = useState<1 | -1>(category.sign);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    onChange(await getCalendarCategories(supabase));
  }

  async function handleSave() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await updateCalendarCategory(supabase, category.id, { name: name.trim(), sign });
      setEditing(false);
      await refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Удалить категорию «${category.name}»? События с этой категорией не удалятся, но у них останется старое название.`)) return;
    setBusy(true);
    try {
      await deleteCalendarCategory(supabase, category.id);
      await refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при удалении");
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 py-1.5">
        <Input value={name} onChange={(e) => setName(e.target.value)} className="text-xs" />
        <Select value={sign} onChange={(e) => setSign(Number(e.target.value) as 1 | -1)} className="w-28 text-xs">
          <option value={-1}>Расход</option>
          <option value={1}>Доход</option>
        </Select>
        <Button onClick={handleSave} disabled={busy} className="text-xs px-2 py-1 shrink-0">
          ОК
        </Button>
        <Button variant="ghost" onClick={() => setEditing(false)} className="text-xs px-2 py-1 shrink-0">
          Отмена
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span className="text-text-secondary">
        {category.name} <span className="text-xs text-text-muted">({category.sign === 1 ? "доход" : "расход"})</span>
      </span>
      <div className="flex gap-3">
        <button onClick={() => setEditing(true)} className="text-xs text-text-muted hover:text-text-primary">
          изменить
        </button>
        <button onClick={handleDelete} className="text-xs text-text-muted hover:text-danger">
          ✕
        </button>
      </div>
    </div>
  );
}

export function CalendarCategoryManager({ initialCategories }: { initialCategories: CalendarCategory[] }) {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState(initialCategories);

  return (
    <Card className="mb-6">
      <button
        onClick={() => setOpen((v) => !v)}
        className="text-sm font-medium text-text-primary flex items-center gap-1.5"
      >
        Категории событий ({categories.length}) {open ? "▾" : "▸"}
      </button>
      {open && (
        <div className="mt-2">
          {categories.map((c) => (
            <CategoryRow key={c.id} category={c} onChange={setCategories} />
          ))}
        </div>
      )}
    </Card>
  );
}
