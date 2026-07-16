"use client";

import { useState } from "react";
import type { Debt, GoalHorizon } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button, Input, Label, Select } from "@/components/ui/form";
import { createGoal } from "@/lib/queries/goals";
import { createClient } from "@/lib/supabase/client";

const HORIZON_OPTIONS: { value: GoalHorizon; label: string }[] = [
  { value: "now", label: "Сейчас (1–3 месяца)" },
  { value: "year", label: "До года" },
  { value: "mid", label: "1–5 лет" },
  { value: "long", label: "5+ лет" },
];

export function NewGoalForm({ debts, onCreated }: { debts: Debt[]; onCreated: () => void }) {
  const [supabase] = useState(() => createClient());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [horizon, setHorizon] = useState<GoalHorizon>("now");
  const [linkedDebtIds, setLinkedDebtIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const activeDebts = debts.filter((d) => d.status !== "closed");

  function toggleDebt(id: string) {
    setLinkedDebtIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSubmit() {
    if (!title.trim()) {
      alert("Укажите название цели");
      return;
    }
    if (linkedDebtIds.length === 0 && !targetAmount) {
      alert("Укажите целевую сумму или привяжите долг");
      return;
    }
    setBusy(true);
    try {
      await createGoal(supabase, {
        title,
        targetAmount: Number(targetAmount) || 0,
        currentAmount: 0,
        targetDate: targetDate || undefined,
        horizon,
        linkedDebtIds,
      });
      setTitle("");
      setTargetAmount("");
      setTargetDate("");
      setHorizon("now");
      setLinkedDebtIds([]);
      setOpen(false);
      onCreated();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при создании цели");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="mb-6">
        + Добавить цель
      </Button>
    );
  }

  return (
    <Card className="mb-6">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <Label>Название цели</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Напр. Закрыть Озон" />
        </div>
        <div>
          <Label>Горизонт планирования</Label>
          <Select value={horizon} onChange={(e) => setHorizon(e.target.value as GoalHorizon)}>
            {HORIZON_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {activeDebts.length > 0 && (
        <div className="mb-4">
          <Label>Привязать к долгу (прогресс тогда считается автоматически)</Label>
          <div className="space-y-1.5">
            {activeDebts.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-sm text-text-secondary">
                <input
                  type="checkbox"
                  checked={linkedDebtIds.includes(d.id)}
                  onChange={() => toggleDebt(d.id)}
                />
                {d.title} ({d.remaining.toLocaleString("ru-RU")} ₽ осталось)
              </label>
            ))}
          </div>
        </div>
      )}

      {linkedDebtIds.length === 0 && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <Label>Целевая сумма, ₽</Label>
            <Input
              type="number"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>Целевая дата (необязательно)</Label>
            <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
        </div>
      )}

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
