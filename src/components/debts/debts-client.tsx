"use client";

import { useState, useCallback, useEffect } from "react";
import type { DragEvent } from "react";
import type { Debt, Payment } from "@/lib/types";
import { getDebts, getPayments, reorderDebts } from "@/lib/queries/debts";
import { createClient } from "@/lib/supabase/client";
import { DebtCard } from "@/components/debts/debt-card";
import { NewDebtForm } from "@/components/debts/new-debt-form";
import { Card } from "@/components/ui/card";

export function DebtsClient({
  initialDebts,
  initialPayments,
}: {
  initialDebts: Debt[];
  initialPayments: Payment[];
}) {
  const [supabase] = useState(() => createClient());
  const [debts, setDebts] = useState<Debt[]>(initialDebts);
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [loading, setLoading] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Локальный порядок активных долгов — то, чем управляет перетаскивание.
  // Синхронизируется с сервером при каждом refresh (после добавления/удаления/оплаты).
  const [activeOrder, setActiveOrder] = useState<Debt[]>(() =>
    initialDebts.filter((d) => d.status !== "closed").sort((a, b) => b.priority - a.priority)
  );

  useEffect(() => {
    setActiveOrder(debts.filter((d) => d.status !== "closed").sort((a, b) => b.priority - a.priority));
  }, [debts]);

  const closed = debts.filter((d) => d.status === "closed");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [d, p] = await Promise.all([getDebts(supabase), getPayments(supabase)]);
      setDebts(d);
      setPayments(p);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  function handleDragStart(index: number) {
    return (e: DragEvent) => {
      setDragIndex(index);
      e.dataTransfer.effectAllowed = "move";
    };
  }

  function handleDragOver(index: number) {
    return (e: DragEvent) => {
      e.preventDefault();
      if (dragIndex === null || dragIndex === index) return;
      setActiveOrder((prev) => {
        const next = [...prev];
        const [moved] = next.splice(dragIndex, 1);
        next.splice(index, 0, moved);
        return next;
      });
      setDragIndex(index);
    };
  }

  async function handleDragEnd() {
    setDragIndex(null);
    try {
      await reorderDebts(supabase, activeOrder.map((d) => d.id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Не удалось сохранить порядок");
      refresh();
    }
  }

  return (
    <div>
      <NewDebtForm onCreated={refresh} />

      {loading && <div className="text-xs text-text-muted mb-4">Обновляю…</div>}

      {activeOrder.length === 0 && closed.length === 0 ? (
        <Card>
          <div className="text-sm text-text-muted">
            Долгов пока нет. Добавьте первый — приложение сразу начнёт считать прогноз закрытия и переплату.
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {activeOrder.length > 1 && (
            <div className="text-xs text-text-muted">Перетаскивайте карточки за ⠿, чтобы изменить порядок</div>
          )}
          {activeOrder.map((d, index) => (
            <DebtCard
              key={d.id}
              debt={d}
              payments={payments.filter((p) => p.debtId === d.id)}
              onChange={refresh}
              dragHandleProps={{
                draggable: true,
                onDragStart: handleDragStart(index),
                onDragOver: handleDragOver(index),
                onDrop: (e: DragEvent) => e.preventDefault(),
                onDragEnd: handleDragEnd,
              }}
            />
          ))}
          {closed.length > 0 && (
            <>
              <div className="text-xs text-text-muted mt-8 mb-2">
                Закрытые долги ({closed.length})
              </div>
              {closed.map((d) => (
                <DebtCard
                  key={d.id}
                  debt={d}
                  payments={payments.filter((p) => p.debtId === d.id)}
                  onChange={refresh}
                />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
