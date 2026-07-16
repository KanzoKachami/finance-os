"use client";

import { useState, useCallback } from "react";
import type { Debt, Goal, GoalHorizon } from "@/lib/types";
import { getGoals, getGoalDebtLinks, updateGoalHorizon } from "@/lib/queries/goals";
import { createClient } from "@/lib/supabase/client";
import { NewGoalForm } from "@/components/goals/new-goal-form";
import { GoalCard } from "@/components/goals/goal-card";
import { GoalDetailModal } from "@/components/goals/goal-detail-modal";
import { Card } from "@/components/ui/card";

const COLUMNS: { value: GoalHorizon; label: string }[] = [
  { value: "now", label: "Сейчас" },
  { value: "year", label: "До года" },
  { value: "mid", label: "1–5 лет" },
  { value: "long", label: "5+ лет" },
];

export function GoalsClient({
  initialGoals,
  initialLinks,
  debts,
}: {
  initialGoals: Goal[];
  initialLinks: Record<string, string[]>;
  debts: Debt[];
}) {
  const [supabase] = useState(() => createClient());
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [links, setLinks] = useState<Record<string, string[]>>(initialLinks);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const [dragGoalId, setDragGoalId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<GoalHorizon | null>(null);

  const refresh = useCallback(async () => {
    const [g, l] = await Promise.all([getGoals(supabase), getGoalDebtLinks(supabase)]);
    setGoals(g);
    setLinks(l);
  }, [supabase]);

  async function handleDrop(horizon: GoalHorizon) {
    setDragOverColumn(null);
    if (!dragGoalId) return;
    const goal = goals.find((g) => g.id === dragGoalId);
    if (!goal || goal.horizon === horizon) {
      setDragGoalId(null);
      return;
    }
    // Оптимистично двигаем карточку сразу, не дожидаясь ответа сервера
    setGoals((prev) => prev.map((g) => (g.id === dragGoalId ? { ...g, horizon } : g)));
    setDragGoalId(null);
    try {
      await updateGoalHorizon(supabase, goal.id, horizon);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Не удалось переместить цель");
      refresh();
    }
  }

  return (
    <div>
      <NewGoalForm debts={debts} onCreated={refresh} />

      {goals.length === 0 ? (
        <Card>
          <div className="text-sm text-text-muted">
            Целей пока нет. Например: «Закрыть Озон» (привяжите к долгу) или «Подушка 500 000» (без привязки).
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const columnGoals = goals.filter((g) => g.horizon === col.value);
            return (
              <div
                key={col.value}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverColumn(col.value);
                }}
                onDragLeave={() => setDragOverColumn((c) => (c === col.value ? null : c))}
                onDrop={() => handleDrop(col.value)}
                className={`rounded-card border p-3 min-h-[140px] transition-colors ${
                  dragOverColumn === col.value ? "border-accent bg-bg-raised/40" : "border-border bg-bg-surface/40"
                }`}
              >
                <div className="text-xs font-medium text-text-secondary mb-3 px-0.5 flex items-center justify-between">
                  <span>{col.label}</span>
                  <span className="text-text-muted">{columnGoals.length}</span>
                </div>
                <div className="space-y-2">
                  {columnGoals.map((g) => {
                    const linkedDebtIds = links[g.id] || [];
                    const linkedDebts = debts.filter((d) => linkedDebtIds.includes(d.id));
                    return (
                      <GoalCard
                        key={g.id}
                        goal={g}
                        linkedDebts={linkedDebts}
                        onClick={() => setActiveGoal(g)}
                        dragHandleProps={{
                          draggable: true,
                          onDragStart: () => setDragGoalId(g.id),
                          onDragEnd: () => setDragGoalId(null),
                        }}
                      />
                    );
                  })}
                  {columnGoals.length === 0 && (
                    <div className="text-xs text-text-muted py-4 text-center">Пусто</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeGoal && (
        <GoalDetailModal
          goal={activeGoal}
          linkedDebts={debts.filter((d) => (links[activeGoal.id] || []).includes(d.id))}
          onClose={() => setActiveGoal(null)}
          onChange={refresh}
        />
      )}
    </div>
  );
}
