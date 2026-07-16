import type { SupabaseClient } from "@supabase/supabase-js";
import type { Debt, Payment } from "@/lib/types";

/**
 * Единственное место, где приложение говорит с таблицами debts/payments.
 * UI и Engine Layer работают с camelCase-объектами Debt/Payment,
 * а сюда спрятаны детали snake_case-схемы Supabase.
 *
 * Каждая функция принимает supabase-клиент первым параметром: страницы
 * (Server Components) передают серверный клиент из lib/supabase/server.ts,
 * а формы ("use client") — браузерный клиент из lib/supabase/client.ts.
 * Так запросы всегда идут от имени вошедшего пользователя, а не анонимно.
 */

function mapDebt(row: any): Debt {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    principal: Number(row.principal),
    remaining: Number(row.remaining),
    interestRate: Number(row.interest_rate),
    openedAt: row.opened_at,
    lastPaymentAt: row.last_payment_at,
    nextPaymentDue: row.next_payment_due,
    minPayment: Number(row.min_payment),
    status: row.status,
    priority: row.priority,
    hasCourtCase: row.has_court_case,
    hasEnforcement: row.has_enforcement,
    hasAgreement: row.has_agreement,
    comment: row.comment,
  };
}

function mapPayment(row: any): Payment {
  return {
    id: row.id,
    debtId: row.debt_id,
    amount: Number(row.amount),
    paidAt: row.paid_at,
    note: row.note,
  };
}

export async function getDebts(supabase: SupabaseClient): Promise<Debt[]> {
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .order("priority", { ascending: false });
  if (error) throw new Error(`Не удалось загрузить долги: ${error.message}`);
  return (data ?? []).map(mapDebt);
}

export async function getPayments(supabase: SupabaseClient): Promise<Payment[]> {
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .order("paid_at", { ascending: false });
  if (error) throw new Error(`Не удалось загрузить платежи: ${error.message}`);
  return (data ?? []).map(mapPayment);
}

export interface NewDebtInput {
  title: string;
  type: Debt["type"];
  principal: number;
  remaining: number;
  interestRate: number;
  openedAt: string;
  minPayment: number;
  nextPaymentDue?: string;
  hasCourtCase: boolean;
  hasEnforcement: boolean;
  hasAgreement: boolean;
  comment?: string;
}

/** Приоритет присваивается автоматически (в начало списка) — порядок теперь управляется перетаскиванием. */
export async function createDebt(supabase: SupabaseClient, input: NewDebtInput): Promise<Debt> {
  const { data: maxRow } = await supabase
    .from("debts")
    .select("priority")
    .order("priority", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextPriority = (maxRow?.priority ?? 0) + 1;

  const { data, error } = await supabase
    .from("debts")
    .insert({
      title: input.title,
      type: input.type,
      principal: input.principal,
      remaining: input.remaining,
      interest_rate: input.interestRate,
      opened_at: input.openedAt,
      min_payment: input.minPayment,
      next_payment_due: input.nextPaymentDue || null,
      priority: nextPriority,
      has_court_case: input.hasCourtCase,
      has_enforcement: input.hasEnforcement,
      has_agreement: input.hasAgreement,
      comment: input.comment || null,
      status: "active",
    })
    .select()
    .single();
  if (error) throw new Error(`Не удалось создать долг: ${error.message}`);
  return mapDebt(data);
}

/** Полное редактирование существующего долга (все поля, кроме статуса/остатка — те меняются только платежами). */
export async function updateDebt(
  supabase: SupabaseClient,
  id: string,
  input: NewDebtInput
): Promise<void> {
  const { error } = await supabase
    .from("debts")
    .update({
      title: input.title,
      type: input.type,
      principal: input.principal,
      interest_rate: input.interestRate,
      opened_at: input.openedAt,
      min_payment: input.minPayment,
      next_payment_due: input.nextPaymentDue || null,
      has_court_case: input.hasCourtCase,
      has_enforcement: input.hasEnforcement,
      has_agreement: input.hasAgreement,
      comment: input.comment || null,
    })
    .eq("id", id);
  if (error) throw new Error(`Не удалось обновить долг: ${error.message}`);
}

/** Сохраняет новый порядок после перетаскивания — первый элемент массива получает наивысший приоритет. */
export async function reorderDebts(supabase: SupabaseClient, orderedIds: string[]): Promise<void> {
  const total = orderedIds.length;
  const updates = orderedIds.map((id, index) =>
    supabase
      .from("debts")
      .update({ priority: total - index })
      .eq("id", id)
  );
  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(`Не удалось сохранить порядок: ${failed.error.message}`);
}

export async function deleteDebt(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("debts").delete().eq("id", id);
  if (error) throw new Error(`Не удалось удалить долг: ${error.message}`);
}

/**
 * Добавляет платёж и одновременно уменьшает remaining/обновляет last_payment_at
 * у долга. Если после платежа remaining <= 0 — долг переводится в status='closed'.
 */
export async function addPayment(
  supabase: SupabaseClient,
  debtId: string,
  amount: number,
  paidAt: string,
  note?: string
) {
  const { data: debtRow, error: debtErr } = await supabase
    .from("debts")
    .select("remaining")
    .eq("id", debtId)
    .single();
  if (debtErr) throw new Error(`Не удалось найти долг: ${debtErr.message}`);

  const { error: paymentErr } = await supabase.from("payments").insert({
    debt_id: debtId,
    amount,
    paid_at: paidAt,
    note: note || null,
  });
  if (paymentErr) throw new Error(`Не удалось сохранить платёж: ${paymentErr.message}`);

  const newRemaining = Math.max(0, Number(debtRow.remaining) - amount);
  const { error: updateErr } = await supabase
    .from("debts")
    .update({
      remaining: newRemaining,
      last_payment_at: paidAt,
      status: newRemaining <= 0 ? "closed" : "active",
    })
    .eq("id", debtId);
  if (updateErr) throw new Error(`Не удалось обновить остаток: ${updateErr.message}`);
}

/** Правит уже внесённый платёж и пересчитывает остаток долга на разницу между старой и новой суммой. */
export async function updatePayment(
  supabase: SupabaseClient,
  paymentId: string,
  input: { amount: number; paidAt: string; note?: string }
): Promise<void> {
  const { data: paymentRow, error: paymentErr } = await supabase
    .from("payments")
    .select("debt_id, amount")
    .eq("id", paymentId)
    .single();
  if (paymentErr) throw new Error(`Не удалось найти платёж: ${paymentErr.message}`);

  const { data: debtRow, error: debtErr } = await supabase
    .from("debts")
    .select("remaining, principal")
    .eq("id", paymentRow.debt_id)
    .single();
  if (debtErr) throw new Error(`Не удалось найти долг: ${debtErr.message}`);

  const delta = input.amount - Number(paymentRow.amount);
  const newRemaining = Math.min(
    Number(debtRow.principal),
    Math.max(0, Number(debtRow.remaining) - delta)
  );

  const { error: updatePaymentErr } = await supabase
    .from("payments")
    .update({ amount: input.amount, paid_at: input.paidAt, note: input.note || null })
    .eq("id", paymentId);
  if (updatePaymentErr) throw new Error(`Не удалось сохранить платёж: ${updatePaymentErr.message}`);

  const { error: updateDebtErr } = await supabase
    .from("debts")
    .update({ remaining: newRemaining, status: newRemaining <= 0 ? "closed" : "active" })
    .eq("id", paymentRow.debt_id);
  if (updateDebtErr) throw new Error(`Не удалось обновить остаток: ${updateDebtErr.message}`);
}

/** Удаляет платёж и возвращает его сумму обратно в остаток долга. */
export async function deletePayment(supabase: SupabaseClient, paymentId: string): Promise<void> {
  const { data: paymentRow, error: paymentErr } = await supabase
    .from("payments")
    .select("debt_id, amount")
    .eq("id", paymentId)
    .single();
  if (paymentErr) throw new Error(`Не удалось найти платёж: ${paymentErr.message}`);

  const { data: debtRow, error: debtErr } = await supabase
    .from("debts")
    .select("remaining, principal")
    .eq("id", paymentRow.debt_id)
    .single();
  if (debtErr) throw new Error(`Не удалось найти долг: ${debtErr.message}`);

  const newRemaining = Math.min(
    Number(debtRow.principal),
    Number(debtRow.remaining) + Number(paymentRow.amount)
  );

  const { error: deleteErr } = await supabase.from("payments").delete().eq("id", paymentId);
  if (deleteErr) throw new Error(`Не удалось удалить платёж: ${deleteErr.message}`);

  const { error: updateDebtErr } = await supabase
    .from("debts")
    .update({ remaining: newRemaining, status: "active" })
    .eq("id", paymentRow.debt_id);
  if (updateDebtErr) throw new Error(`Не удалось обновить остаток: ${updateDebtErr.message}`);
}
