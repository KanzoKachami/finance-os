"use client";

import clsx from "clsx";
import type { ExpandedEvent } from "@/engine/calendar-engine";
import { toLocalDateString } from "@/lib/date-utils";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function MonthCalendarGrid({
  month,
  year,
  eventsByDate,
  goalMarkersByDate,
  selectedDate,
  onSelectDate,
}: {
  month: number; // 1-12
  year: number;
  eventsByDate: Record<string, ExpandedEvent[]>;
  goalMarkersByDate?: Record<string, string[]>;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}) {
  const firstOfMonth = new Date(year, month - 1, 1);
  const lastOfMonth = new Date(year, month, 0);
  const daysInMonth = lastOfMonth.getDate();

  // ISO: понедельник = 1 ... воскресенье = 7
  const firstWeekday = firstOfMonth.getDay() === 0 ? 7 : firstOfMonth.getDay();
  const leadingBlanks = firstWeekday - 1;

  const todayKey = toLocalDateString(new Date());

  const cells: (number | null)[] = [
    ...Array(leadingBlanks).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-xs text-text-muted py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={`blank-${i}`} />;

          const dateKey = toLocalDateString(new Date(year, month - 1, day));
          const dayEvents = eventsByDate[dateKey] || [];
          const goalTitles = goalMarkersByDate?.[dateKey] || [];
          const netAmount = dayEvents.reduce((s, e) => s + e.amount, 0);
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;

          return (
            <button
              key={dateKey}
              onClick={() => onSelectDate(dateKey)}
              title={goalTitles.length > 0 ? `Цель: ${goalTitles.join(", ")}` : undefined}
              className={clsx(
                "aspect-square rounded-md border text-left p-1.5 flex flex-col justify-between transition-colors",
                isSelected
                  ? "border-accent bg-bg-raised"
                  : "border-border bg-bg-surface hover:border-border-strong",
                isToday && !isSelected && "border-accent/50"
              )}
            >
              <div className="flex items-center justify-between">
                <span className={clsx("text-xs", isToday ? "text-accent font-medium" : "text-text-secondary")}>
                  {day}
                </span>
                {goalTitles.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
              </div>
              {dayEvents.length > 0 && (
                <span
                  className={clsx(
                    "text-[10px] font-mono leading-tight",
                    netAmount >= 0 ? "text-success" : "text-danger"
                  )}
                >
                  {netAmount >= 0 ? "+" : ""}
                  {Math.round(netAmount / 1000)}к
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
