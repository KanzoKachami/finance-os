"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";
import type { BudgetMonthPoint } from "@/engine/analytics-engine";

const COLORS = {
  accent: "#6E6BF5",
  danger: "#E5584F",
  grid: "#232327",
  textMuted: "#5F5F66",
  surface: "#131316",
};

export function BudgetHistoryChart({ data }: { data: BudgetMonthPoint[] }) {
  if (data.length === 0) {
    return (
      <Card>
        <div className="text-sm font-medium text-text-primary mb-1">Бюджет: план / факт по месяцам</div>
        <div className="text-xs text-text-muted py-8 text-center">
          Заполните план/факт в разделе «Бюджет» хотя бы за один месяц — тогда появится график.
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-4">Бюджет: план / факт по месяцам</div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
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
            formatter={(value: number) => `${Math.round(value).toLocaleString("ru-RU")} ₽`}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "#9A9AA2" }} />
          <Bar dataKey="planned" name="План" fill={COLORS.accent} radius={[4, 4, 0, 0]} />
          <Bar dataKey="actual" name="Факт" fill={COLORS.danger} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
