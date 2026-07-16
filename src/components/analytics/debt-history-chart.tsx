"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";
import type { DebtHistoryPoint } from "@/engine/analytics-engine";

const COLORS = {
  danger: "#E5584F",
  grid: "#232327",
  textMuted: "#5F5F66",
  surface: "#131316",
};

export function DebtHistoryChart({ data }: { data: DebtHistoryPoint[] }) {
  if (data.length < 2) {
    return (
      <Card>
        <div className="text-sm font-medium text-text-primary mb-1">Динамика долгов</div>
        <div className="text-xs text-text-muted py-8 text-center">
          Недостаточно истории — график появится, когда пройдёт хотя бы пара месяцев с открытия долгов.
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-4">Динамика общего долга</div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="monthLabel" stroke={COLORS.textMuted} fontSize={11} tickLine={false} axisLine={false} />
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
            formatter={(value: number) => [`${Math.round(value).toLocaleString("ru-RU")} ₽`, "Остаток долга"]}
          />
          <Line type="monotone" dataKey="totalRemaining" stroke={COLORS.danger} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
