import type { Debt, Payment } from "@/lib/types";

/**
 * DebtEngine — вся расчётная логика по долгам в одном месте.
 * UI, Dashboard и AI Assistant вызывают эти функции, а не считают сами.
 */

export function totalPaid(payments: Payment[], debtId: string): number {
  return payments
    .filter((p) => p.debtId === debtId)
    .reduce((sum, p) => sum + p.amount, 0);
}

export function progressPercent(debt: Debt): number {
  if (debt.principal <= 0) return 0;
  const paid = debt.principal - debt.remaining;
  return Math.min(100, Math.max(0, (paid / debt.principal) * 100));
}

/**
 * Простая оценка даты закрытия долга при условии, что минимальный платёж
 * вносится ежемесячно без ускорения. Не учитывает капитализацию процентов
 * день в день — для точной амортизационной таблицы потребуется отдельная
 * функция с графиком начисления процентов конкретного банка.
 */
export function estimateClosingDate(debt: Debt): Date | null {
  if (debt.remaining <= 0 || debt.minPayment <= 0) return null;

  const monthlyRate = debt.interestRate / 100 / 12;
  let balance = debt.remaining;
  let months = 0;
  const MAX_MONTHS = 600; // защита от бесконечного цикла, если платёж не покрывает проценты

  while (balance > 0 && months < MAX_MONTHS) {
    const interest = balance * monthlyRate;
    balance = balance + interest - debt.minPayment;
    months++;
  }

  if (months >= MAX_MONTHS) return null; // платёж не покрывает проценты — долг не закроется

  const closingDate = new Date();
  closingDate.setMonth(closingDate.getMonth() + months);
  return closingDate;
}

export function estimateRemainingInterest(debt: Debt): number {
  const monthlyRate = debt.interestRate / 100 / 12;
  let balance = debt.remaining;
  let totalInterest = 0;
  let months = 0;
  const MAX_MONTHS = 600;

  while (balance > 0 && months < MAX_MONTHS) {
    const interest = balance * monthlyRate;
    totalInterest += interest;
    balance = balance + interest - debt.minPayment;
    months++;
  }

  return months >= MAX_MONTHS ? Infinity : totalInterest;
}

/** Сколько подушки высвободится (или, наоборот, будет потрачено), если закрыть долг сейчас целиком. */
export function simulateEarlyPayoff(debt: Debt, currentBalance: number) {
  const balanceAfter = currentBalance - debt.remaining;
  const interestSaved = estimateRemainingInterest(debt);
  return { balanceAfter, interestSaved };
}
