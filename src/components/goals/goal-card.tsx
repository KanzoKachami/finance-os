"use client";

import type { Debt, Goal } from "@/lib/types";
import { computeGoalProgress } from "@/engine/goal-engine";

export function GoalCard({
  goal,
  linkedDebts,
  onClick,
  dragHandleProps,
}: {
  goal: Goal;
  linkedDebts: Debt[];
  onClick: () => void;
  dragHandleProps?: {
    draggable: boolean;
    onDragStart: (e: React.DragEvent) => void;
    onDragEnd: (e: React.DragEvent) => void;
  };
}) {
  const progress = computeGoalProgress(goal, linkedDebts);

  return (
    <div
      onClick={onClick}
      draggable={dragHandleProps?.draggable}
      onDragStart={dragHandleProps?.onDragStart}
      onDragEnd={dragHandleProps?.onDragEnd}
      className="rounded-card border border-border bg-bg-surface p-3.5 cursor-pointer hover:border-border-strong transition-colors active:cursor-grabbing"
    >
      <div className="text-sm text-text-primary mb-2 leading-snug">{goal.title}</div>
      <div className="w-full h-1.5 rounded-full bg-bg-raised overflow-hidden mb-1.5">
        <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${progress.percent}%` }} />
      </div>
      <div className="flex justify-between text-xs text-text-muted">
        <span>{Math.round(progress.percent)}%</span>
        <span className="font-mono">{Math.round(progress.currentAmount).toLocaleString("ru-RU")} / {progress.targetAmount.toLocaleString("ru-RU")} ₽</span>
      </div>
    </div>
  );
}
