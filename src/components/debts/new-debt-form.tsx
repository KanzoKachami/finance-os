"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/form";
import { createDebt, type NewDebtInput } from "@/lib/queries/debts";
import { createClient } from "@/lib/supabase/client";
import { DebtFormFields } from "@/components/debts/debt-form-fields";
import { todayLocalDateString } from "@/lib/date-utils";

const EMPTY: NewDebtInput = {
  title: "",
  type: "bank",
  principal: 0,
  remaining: 0,
  interestRate: 0,
  openedAt: todayLocalDateString(),
  minPayment: 0,
  nextPaymentDue: "",
  hasCourtCase: false,
  hasEnforcement: false,
  hasAgreement: false,
  comment: "",
};

export function NewDebtForm({ onCreated }: { onCreated: () => void }) {
  const [supabase] = useState(() => createClient());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<NewDebtInput>(EMPTY);
  const [busy, setBusy] = useState(false);

  function update<K extends keyof NewDebtInput>(key: K, value: NewDebtInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit() {
    if (!form.title.trim() || form.principal <= 0) {
      alert("Укажите название и сумму долга");
      return;
    }
    setBusy(true);
    try {
      await createDebt(supabase, {
        ...form,
        remaining: form.remaining || form.principal,
      });
      setForm(EMPTY);
      setOpen(false);
      onCreated();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при создании долга");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="mb-6">
        + Добавить долг
      </Button>
    );
  }

  return (
    <Card className="mb-6">
      <DebtFormFields form={form} update={update} />
      <div className="flex gap-2">
        <Button onClick={handleSubmit} disabled={busy}>
          Сохранить
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Отмена
        </Button>
      </div>
    </Card>
  );
}
