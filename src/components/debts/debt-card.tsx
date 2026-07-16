"use client";

import { useState } from "react";
import type { DragEvent } from "react";
import { GripVertical } from "lucide-react";
import type { Debt } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button, Input } from "@/components/ui/form";
import {
  progressPercent,
  estimateClosingDate,
  estimateRemainingInterest,
} from "@/engine/debt-engine";
import { addPayment, deleteDebt, updateDebt, type NewDebtInput } from "@/lib/queries/debts";
import { createClient } from "@/lib/supabase/client";
import { DebtFormFields } from "@/components/debts/debt-form-fields";
import { PaymentRow } from "@/components/debts/payment-row";
import type { Payment } from "@/lib/types";
import { todayLocalDateString, parseLocalDate } from "@/lib/date-utils";

const TYPE_LABEL: Record<Debt["type"], string> = {
  bank: "Банк",
  person: "Физлицо",
  supplier: "Поставщик",
};

function debtToFormInput(debt: Debt): NewDebtInput {
  return {
    title: debt.title,
    type: debt.type,
    principal: debt.principal,
    remaining: debt.remaining,
    interestRate: debt.interestRate,
    openedAt: debt.openedAt,
    minPayment: debt.minPayment,
    nextPaymentDue: debt.nextPaymentDue || "",
    hasCourtCase: debt.hasCourtCase,
    hasEnforcement: debt.hasEnforcement,
    hasAgreement: debt.hasAgreement,
    comment: debt.comment || "",
  };
}

export function DebtCard({
  debt,
  payments,
  onChange,
  dragHandleProps,
}: {
  debt: Debt;
  payments: Payment[];
  onChange: () => void;
  /** Пропсы для drag-and-drop передаются из родителя (DebtsClient), где живёт логика порядка. */
  dragHandleProps?: {
    draggable: boolean;
    onDragStart: (e: DragEvent) => void;
    onDragOver: (e: DragEvent) => void;
    onDrop: (e: DragEvent) => void;
    onDragEnd: (e: DragEvent) => void;
  };
}) {
  const [supabase] = useState(() => createClient());
  const [paymentAmount, setPaymentAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<NewDebtInput>(() => debtToFormInput(debt));

  const progress = progressPercent(debt);
  const closingDate = estimateClosingDate(debt);
  const remainingInterest = estimateRemainingInterest(debt);

  function updateEditField<K extends keyof NewDebtInput>(key: K, value: NewDebtInput[K]) {
    setEditForm((f) => ({ ...f, [key]: value }));
  }

  async function handleAddPayment() {
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) return;
    setBusy(true);
    try {
      await addPayment(supabase, debt.id, amount, todayLocalDateString());
      setPaymentAmount("");
      setShowPaymentForm(false);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении платежа");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Удалить «${debt.title}»? Это действие нельзя отменить.`)) return;
    setBusy(true);
    try {
      await deleteDebt(supabase, debt.id);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при удалении");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit() {
    if (!editForm.title.trim() || editForm.principal <= 0) {
      alert("Укажите название и сумму долга");
      return;
    }
    setBusy(true);
    try {
      await updateDebt(supabase, debt.id, editForm);
      setEditing(false);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении изменений");
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <Card>
        <div className="text-sm font-medium text-text-primary mb-3">Редактирование: {debt.title}</div>
        <DebtFormFields form={editForm} update={updateEditField} />
        <div className="flex gap-2">
          <Button onClick={handleSaveEdit} disabled={busy}>
            Сохранить
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Отмена
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card
      className={debt.status === "closed" ? "opacity-50" : ""}
      onDragOver={dragHandleProps?.onDragOver}
      onDrop={dragHandleProps?.onDrop}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-2">
          {dragHandleProps && (
            <span
              draggable={dragHandleProps.draggable}
              onDragStart={dragHandleProps.onDragStart}
              onDragEnd={dragHandleProps.onDragEnd}
              className="cursor-grab active:cursor-grabbing text-text-muted hover:text-text-secondary mt-0.5"
              title="Перетащите, чтобы изменить порядок"
            >
              <GripVertical size={16} />
            </span>
          )}
          <div>
            <div className="text-sm font-medium text-text-primary">{debt.title}</div>
            <div className="text-xs text-text-muted mt-0.5">
              {TYPE_LABEL[debt.type]} · {debt.interestRate}% годовых
              {debt.status === "closed" && " · закрыт"}
            </div>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button
            variant="ghost"
            className="text-xs px-2 py-1"
            onClick={() => {
              setEditForm(debtToFormInput(debt));
              setEditing(true);
            }}
          >
            Изменить
          </Button>
          <Button variant="ghost" className="text-xs px-2 py-1" onClick={handleDelete} disabled={busy}>
            Удалить
          </Button>
        </div>
      </div>

      <div className="w-full h-1.5 rounded-full bg-bg-raised overflow-hidden mb-2">
        <div
          className="h-full bg-accent rounded-full transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-text-muted mb-4">
        <span>{Math.round(progress)}% выплачено</span>
        <span className="font-mono">{debt.remaining.toLocaleString("ru-RU")} ₽ осталось</span>
      </div>

      {debt.status !== "closed" && (
        <div className="grid grid-cols-2 gap-3 text-xs text-text-secondary mb-4">
          <div>
            <span className="text-text-muted">Прогноз закрытия: </span>
            {closingDate
              ? closingDate.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
              : "платёж не покрывает проценты"}
          </div>
          <div>
            <span className="text-text-muted">Ещё переплата: </span>
            {remainingInterest === Infinity
              ? "—"
              : `${Math.round(remainingInterest).toLocaleString("ru-RU")} ₽`}
          </div>
          {debt.nextPaymentDue && (
            <div>
              <span className="text-text-muted">Следующий платёж: </span>
              {parseLocalDate(debt.nextPaymentDue).toLocaleDateString("ru-RU")}
            </div>
          )}
          <div>
            <span className="text-text-muted">Мин. платёж: </span>
            {debt.minPayment.toLocaleString("ru-RU")} ₽
          </div>
        </div>
      )}

      {(debt.hasCourtCase || debt.hasEnforcement) && (
        <div className="text-xs text-danger mb-3">
          {debt.hasCourtCase && "Есть суд. "}
          {debt.hasEnforcement && "Есть исполнительное производство."}
        </div>
      )}

      {debt.comment && (
        <div className="text-xs text-text-secondary mb-3 italic">
          «{debt.comment}»
        </div>
      )}

      {debt.status !== "closed" && (
        <>
          {showPaymentForm ? (
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Сумма платежа"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="text-xs"
              />
              <Button onClick={handleAddPayment} disabled={busy} className="shrink-0">
                Внести
              </Button>
              <Button variant="ghost" onClick={() => setShowPaymentForm(false)} className="shrink-0">
                Отмена
              </Button>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setShowPaymentForm(true)} className="text-xs px-0">
              + Внести платёж
            </Button>
          )}
        </>
      )}

      {payments.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border">
          <button
            onClick={() => setShowHistory((v) => !v)}
            className="text-xs text-text-muted hover:text-text-primary"
          >
            {showHistory ? "Скрыть историю платежей" : `История платежей (${payments.length})`}
          </button>
          {showHistory && (
            <div className="mt-2">
              {payments
                .slice()
                .sort((a, b) => parseLocalDate(b.paidAt).getTime() - parseLocalDate(a.paidAt).getTime())
                .map((p) => (
                  <PaymentRow key={p.id} payment={p} onChange={onChange} />
                ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
