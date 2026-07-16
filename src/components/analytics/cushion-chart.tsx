"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";
import type { Checkin } from "@/lib/queries/checkins";
import { parseLocalDate } from "@/lib/date-utils";

const COLORS = {
  accent: "#6E6BF5",
  warning: "#D9A441",
  grid: "#232327",
  textMuted: "#5F5F66",
  surface: "#131316",
};

export function CushionChart({
  checkins,
  safetyCushionTarget,
}: {
  checkins: Checkin[];
  safetyCushionTarget: number;
}) {
  if (checkins.length < 2) {
    return (
      <Card>
        <div className="text-sm font-medium text-text-primary mb-1">Динамика подушки</div>
        <div className="text-xs text-text-muted py-8 text-center">
          Нужно хотя бы 2 чек-ина на Dashboard, чтобы построить график — сейчас {checkins.length}.
        </div>
      </Card>
    );
  }

  const data = checkins.map((c) => ({
    label: parseLocalDate(c.date).toLocaleDateString("ru-RU", { day: "2-digit", month: "short" }),
    balance: c.totalBalance,
  }));

  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-4">Динамика подушки (по чек-инам)</div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" stroke={COLORS.textMuted} fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            stroke={COLORS.textMuted}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${Math.round(v / 1000)}к`}
          />
          <Tooltip
            contentStyle={{ background: COLORS.surface, border: `1px solid ${COLORS.grid}`, borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "#EDEDEF" }}
            formatter={(value: number) => [`${Math.round(value).toLocaleString("ru-RU")} ₽`, "Баланс"]}
          />
          {safetyCushionTarget > 0 && (
            <ReferenceLine
              y={safetyCushionTarget}
              stroke={COLORS.warning}
              strokeDasharray="4 4"
              label={{ value: "Цель подушки", position: "insideTopRight", fill: COLORS.warning, fontSize: 10 }}
            />
          )}
          <Line type="monotone" dataKey="balance" stroke={COLORS.accent} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
