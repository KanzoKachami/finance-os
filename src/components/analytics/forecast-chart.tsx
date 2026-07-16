"use client";

import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/form";
import { projectForwardMonthly } from "@/engine/analytics-engine";
import type { BurnRateResult } from "@/engine/burn-rate-engine";
import type { CalendarEvent } from "@/lib/types";

const COLORS = {
  accent: "#6E6BF5",
  danger: "#E5584F",
  grid: "#232327",
  textMuted: "#5F5F66",
  surface: "#131316",
};

const HORIZONS = [3, 6, 12];

export function ForecastChart({
  currentBalance,
  events,
  burnRate,
}: {
  currentBalance: number;
  events: CalendarEvent[];
  burnRate: BurnRateResult | null;
}) {
  const [horizon, setHorizon] = useState(3);

  const data = useMemo(
    () => projectForwardMonthly(currentBalance, events, burnRate, horizon),
    [currentBalance, events, burnRate, horizon]
  );

  const goesNegative = data.some((p) => p.balance < 0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm font-medium text-text-primary">Прогноз остатка денег</div>
        <div className="flex gap-1">
          {HORIZONS.map((h) => (
            <Button
              key={h}
              variant={horizon === h ? "primary" : "ghost"}
              onClick={() => setHorizon(h)}
              className="text-xs px-2 py-1"
            >
              {h} мес
            </Button>
          ))}
        </div>
      </div>

      {!burnRate && (
        <div className="text-xs text-text-muted mb-3">
          Прогноз пока без учёта реального темпа трат — сделайте 2+ чек-ина на Dashboard для точности.
        </div>
      )}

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
            formatter={(value: number) => [`${Math.round(value).toLocaleString("ru-RU")} ₽`, "Прогноз баланса"]}
          />
          <ReferenceLine y={0} stroke={COLORS.danger} strokeDasharray="3 3" />
          <Line type="monotone" dataKey="balance" stroke={COLORS.accent} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>

      {goesNegative && (
        <div className="text-xs text-danger mt-2">
          При текущем темпе и известных платежах баланс уходит в минус в этом периоде.
        </div>
      )}
    </Card>
  );
}
