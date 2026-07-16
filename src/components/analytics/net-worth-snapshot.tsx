"use client";

import { Card, MetricCard } from "@/components/ui/card";

export function NetWorthSnapshot({
  totalAssets,
  totalDebt,
}: {
  totalAssets: number;
  totalDebt: number;
}) {
  const netWorth = totalAssets - totalDebt;
  const assetsPct = totalAssets + totalDebt > 0 ? (totalAssets / (totalAssets + totalDebt)) * 100 : 50;

  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-1">Капитал сейчас</div>
      <div className="text-xs text-text-muted mb-4">
        Показываем текущий срез, а не график во времени — историю стоимости активов приложение не хранит
        (только последний введённый снимок в разделе «Активы»).
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <MetricCard label="Активы" value={`${totalAssets.toLocaleString("ru-RU")} ₽`} tone="success" />
        <MetricCard label="Долги" value={`${totalDebt.toLocaleString("ru-RU")} ₽`} tone="danger" />
        <MetricCard
          label="Чистый капитал"
          value={`${netWorth.toLocaleString("ru-RU")} ₽`}
          tone={netWorth >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="w-full h-2.5 rounded-full bg-bg-raised overflow-hidden flex">
        <div className="h-full bg-success" style={{ width: `${assetsPct}%` }} />
        <div className="h-full bg-danger" style={{ width: `${100 - assetsPct}%` }} />
      </div>
    </Card>
  );
}
