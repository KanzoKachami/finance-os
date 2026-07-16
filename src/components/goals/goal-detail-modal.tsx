"use client";

import { useState } from "react";
import type { Debt, Goal, GoalHorizon } from "@/lib/types";
import { updateGoal, updateGoalProgress, deleteGoal } from "@/lib/queries/goals";
import { createClient } from "@/lib/supabase/client";
import { computeGoalProgress } from "@/engine/goal-engine";
import { Button, Input, Label, Select } from "@/components/ui/form";

const HORIZON_LABEL: Record<GoalHorizon, string> = {
  now: "Сейчас",
  year: "До года",
  mid: "1–5 лет",
  long: "5+ лет",
};

export function GoalDetailModal({
  goal,
  linkedDebts,
  onClose,
  onChange,
}: {
  goal: Goal;
  linkedDebts: Debt[];
  onClose: () => void;
  onChange: () => void;
}) {
  const [supabase] = useState(() => createClient());
  const [title, setTitle] = useState(goal.title);
  const [targetAmount, setTargetAmount] = useState(String(goal.targetAmount));
  const [currentAmount, setCurrentAmount] = useState(String(goal.currentAmount));
  const [targetDate, setTargetDate] = useState(goal.targetDate || "");
  const [horizon, setHorizon] = useState<GoalHorizon>(goal.horizon);
  const [busy, setBusy] = useState(false);

  const progress = computeGoalProgress(goal, linkedDebts);
  const isDebtLinked = progress.isDebtLinked;

  async function handleSave() {
    if (!title.trim()) {
      alert("Укажите название цели");
      return;
    }
    setBusy(true);
    try {
      await updateGoal(supabase, goal.id, {
        title,
        targetAmount: Number(targetAmount) || 0,
        targetDate: targetDate || undefined,
        horizon,
      });
      if (!isDebtLinked) {
        await updateGoalProgress(supabase, goal.id, Number(currentAmount) || 0);
      }
      onChange();
      onClose();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Удалить цель «${goal.title}»?`)) return;
    setBusy(true);
    try {
      await deleteGoal(supabase, goal.id);
      onChange();
      onClose();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при удалении");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-card border border-border bg-bg-surface p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4">
          <Label>Название</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="mb-4">
          <Label>Горизонт планирования</Label>
          <Select value={horizon} onChange={(e) => setHorizon(e.target.value as GoalHorizon)}>
            {Object.entries(HORIZON_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        {isDebtLinked ? (
          <div className="mb-4 text-xs text-text-secondary">
            Прогресс считается автоматически из привязанных долгов: {linkedDebts.map((d) => d.title).join(", ")}.
            Сумму менять здесь нельзя — вносите платежи в разделе «Долги».
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <Label>Целевая сумма, ₽</Label>
              <Input type="number" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} />
            </div>
            <div>
              <Label>Текущий прогресс, ₽</Label>
              <Input type="number" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} />
            </div>
          </div>
        )}

        <div className="mb-5">
          <Label>Целевая дата (необязательно)</Label>
          <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>

        <div className="flex items-center justify-between">
          <Button variant="danger" onClick={handleDelete} disabled={busy} className="text-xs px-2 py-1">
            Удалить цель
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Отмена
            </Button>
            <Button onClick={handleSave} disabled={busy}>
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
