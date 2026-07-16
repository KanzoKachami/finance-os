"use client";

import { useState } from "react";
import type { Payment } from "@/lib/types";
import { updatePayment, deletePayment } from "@/lib/queries/debts";
import { createClient } from "@/lib/supabase/client";
import { Input, Button } from "@/components/ui/form";
import { parseLocalDate } from "@/lib/date-utils";

export function PaymentRow({ payment, onChange }: { payment: Payment; onChange: () => void }) {
  const [supabase] = useState(() => createClient());
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(String(payment.amount));
  const [paidAt, setPaidAt] = useState(payment.paidAt);
  const [busy, setBusy] = useState(false);

  async function handleSave() {
    if (!Number(amount)) return;
    setBusy(true);
    try {
      await updatePayment(supabase, payment.id, { amount: Number(amount), paidAt });
      setEditing(false);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Удалить платёж? Сумма вернётся в остаток долга.")) return;
    setBusy(true);
    try {
      await deletePayment(supabase, payment.id);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при удалении");
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2 py-1.5">
        <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} className="text-xs max-w-[140px]" />
        <Input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="text-xs max-w-[120px]"
        />
        <Button onClick={handleSave} disabled={busy} className="text-xs px-2 py-1">
          ОК
        </Button>
        <Button variant="ghost" onClick={() => setEditing(false)} className="text-xs px-2 py-1">
          Отмена
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between py-1.5 text-xs">
      <span className="text-text-secondary">{parseLocalDate(payment.paidAt).toLocaleDateString("ru-RU")}</span>
      <div className="flex items-center gap-3">
        <span className="font-mono text-text-primary">{payment.amount.toLocaleString("ru-RU")} ₽</span>
        <button onClick={() => setEditing(true)} className="text-text-muted hover:text-text-primary">
          изменить
        </button>
        <button onClick={handleDelete} className="text-text-muted hover:text-danger">
          ✕
        </button>
      </div>
    </div>
  );
}
