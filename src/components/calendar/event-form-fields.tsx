"use client";

import { useState } from "react";
import { Label, Input, Select, Button } from "@/components/ui/form";
import type { NewEventInput } from "@/lib/queries/calendar";
import type { CalendarCategory } from "@/lib/queries/calendar-categories";

export function EventFormFields({
  form,
  update,
  categories,
  onCategoryCreated,
}: {
  form: NewEventInput;
  update: <K extends keyof NewEventInput>(key: K, value: NewEventInput[K]) => void;
  categories: CalendarCategory[];
  /** Вызывается после того, как пользователь создал новую категорию прямо из формы. */
  onCategoryCreated: (name: string, sign: 1 | -1) => Promise<void>;
}) {
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySign, setNewCategorySign] = useState<1 | -1>(-1);
  const [busy, setBusy] = useState(false);

  const selected = categories.find((c) => c.name === form.type);
  const sign: 1 | -1 = selected?.sign ?? -1;

  async function handleCreateCategory() {
    if (!newCategoryName.trim()) return;
    setBusy(true);
    try {
      await onCategoryCreated(newCategoryName.trim(), newCategorySign);
      update("type", newCategoryName.trim());
      setNewCategoryName("");
      setAddingCategory(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <Label>Категория</Label>
          {addingCategory ? (
            <div className="flex gap-2">
              <Input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Название категории"
                className="text-xs"
              />
              <Select
                value={newCategorySign}
                onChange={(e) => setNewCategorySign(Number(e.target.value) as 1 | -1)}
                className="w-28 text-xs"
              >
                <option value={-1}>Расход</option>
                <option value={1}>Доход</option>
              </Select>
              <Button onClick={handleCreateCategory} disabled={busy} className="text-xs px-2 py-1 shrink-0">
                ОК
              </Button>
              <Button
                variant="ghost"
                onClick={() => setAddingCategory(false)}
                className="text-xs px-2 py-1 shrink-0"
              >
                ✕
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Select value={form.type} onChange={(e) => update("type", e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Button
                variant="ghost"
                onClick={() => setAddingCategory(true)}
                className="text-xs px-2 shrink-0"
                title="Добавить категорию"
              >
                + Своя
              </Button>
            </div>
          )}
        </div>
        <div>
          <Label>Название</Label>
          <Input value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="Напр. Зарплата за месяц" />
        </div>
        <div>
          <Label>Дата {form.isRecurring && "(первое вхождение)"}</Label>
          <Input type="date" value={form.date} onChange={(e) => update("date", e.target.value)} />
        </div>
        <div>
          <Label>Сумма, ₽ ({sign === 1 ? "доход" : "расход"})</Label>
          <Input
            type="number"
            value={Math.abs(form.amount) || ""}
            onChange={(e) => update("amount", Math.abs(Number(e.target.value)) * sign)}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-text-secondary mb-4">
        <input
          type="checkbox"
          checked={form.isRecurring}
          onChange={(e) => update("isRecurring", e.target.checked)}
        />
        Повторяется каждый месяц
      </label>
    </>
  );
}
