"use client";

import { Label, Input, Select } from "@/components/ui/form";
import type { NewDebtInput } from "@/lib/queries/debts";
import type { Debt } from "@/lib/types";

export function DebtFormFields({
  form,
  update,
}: {
  form: NewDebtInput;
  update: <K extends keyof NewDebtInput>(key: K, value: NewDebtInput[K]) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <Label>Название</Label>
          <Input
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Напр. Озон Банк"
          />
        </div>
        <div>
          <Label>Тип</Label>
          <Select value={form.type} onChange={(e) => update("type", e.target.value as Debt["type"])}>
            <option value="bank">Банк</option>
            <option value="person">Физлицо</option>
            <option value="supplier">Поставщик</option>
          </Select>
        </div>
        <div>
          <Label>Сумма долга (принципал), ₽</Label>
          <Input
            type="number"
            value={form.principal || ""}
            onChange={(e) => update("principal", Number(e.target.value))}
          />
        </div>
        <div>
          <Label>Текущий остаток, ₽</Label>
          <Input
            type="number"
            value={form.remaining || ""}
            onChange={(e) => update("remaining", Number(e.target.value))}
          />
        </div>
        <div>
          <Label>Ставка, % годовых</Label>
          <Input
            type="number"
            value={form.interestRate || ""}
            onChange={(e) => update("interestRate", Number(e.target.value))}
          />
        </div>
        <div>
          <Label>Минимальный платёж, ₽/мес</Label>
          <Input
            type="number"
            value={form.minPayment || ""}
            onChange={(e) => update("minPayment", Number(e.target.value))}
          />
        </div>
        <div>
          <Label>Дата открытия</Label>
          <Input type="date" value={form.openedAt} onChange={(e) => update("openedAt", e.target.value)} />
        </div>
        <div>
          <Label>Следующий платёж (если известно)</Label>
          <Input
            type="date"
            value={form.nextPaymentDue}
            onChange={(e) => update("nextPaymentDue", e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-4 mb-4 text-sm text-text-secondary">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.hasCourtCase}
            onChange={(e) => update("hasCourtCase", e.target.checked)}
          />
          Есть суд
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.hasEnforcement}
            onChange={(e) => update("hasEnforcement", e.target.checked)}
          />
          Есть исполнительное производство
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.hasAgreement}
            onChange={(e) => update("hasAgreement", e.target.checked)}
          />
          Есть договорённость
        </label>
      </div>

      <div className="mb-4">
        <Label>Комментарий</Label>
        <Input value={form.comment} onChange={(e) => update("comment", e.target.value)} />
      </div>
    </>
  );
}
