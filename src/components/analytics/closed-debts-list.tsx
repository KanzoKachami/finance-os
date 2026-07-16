import { Card, MetricCard } from "@/components/ui/card";
import type { ClosedDebtsSummary } from "@/engine/analytics-engine";
import { parseLocalDate } from "@/lib/date-utils";

export function ClosedDebtsList({ summary }: { summary: ClosedDebtsSummary }) {
  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-4">Закрытые кредиты</div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <MetricCard label="Закрыто за всё время" value={`${summary.count}`} tone="success" />
        <MetricCard
          label="Общая сумма закрытых"
          value={`${summary.totalClosedAmount.toLocaleString("ru-RU")} ₽`}
        />
      </div>

      {summary.list.length === 0 ? (
        <div className="text-xs text-text-muted">Пока ни один долг не закрыт полностью.</div>
      ) : (
        <div className="space-y-1.5">
          {summary.list.map((d) => (
            <div key={d.id} className="flex items-center justify-between text-xs">
              <span className="text-text-secondary">{d.title}</span>
              <span className="text-text-muted">
                {d.lastPaymentAt ? parseLocalDate(d.lastPaymentAt).toLocaleDateString("ru-RU") : "—"} ·{" "}
                <span className="font-mono text-text-primary">{d.principal.toLocaleString("ru-RU")} ₽</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
