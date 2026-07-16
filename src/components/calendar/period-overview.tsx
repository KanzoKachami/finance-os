"use client";

import type { CalendarEvent, BudgetEntry } from "@/lib/types";
import { computeMonthIncome, computeMonthExpense } from "@/lib/period-utils";
import { Card } from "@/components/ui/card";

const MONTH_NAMES = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

function Row({
  label,
  income,
  expense,
  onClick,
}: {
  label: string;
  income: number;
  expense: number;
  onClick: () => void;
}) {
  const net = income - expense;
  return (
    <button
      onClick={onClick}
      className="w-full grid grid-cols-4 gap-2 items-center py-2.5 border-b border-border last:border-0 text-sm text-left hover:bg-bg-raised rounded-md px-2 -mx-2 transition-colors"
    >
      <div className="text-text-primary">{label}</div>
      <div className="font-mono text-xs text-success">
        {income > 0 ? "+" : ""}
        {income.toLocaleString("ru-RU")} ₽
      </div>
      <div className="font-mono text-xs text-text-secondary">
        {expense > 0 ? "-" : ""}
        {expense.toLocaleString("ru-RU")} ₽
      </div>
      <div className={`font-mono text-xs ${net >= 0 ? "text-success" : "text-danger"}`}>
        {net >= 0 ? "+" : ""}
        {net.toLocaleString("ru-RU")} ₽
      </div>
    </button>
  );
}

function Header() {
  return (
    <div className="grid grid-cols-4 gap-2 text-xs text-text-muted mb-1 px-2">
      <div />
      <div>Доход</div>
      <div>Расход</div>
      <div>Баланс</div>
    </div>
  );
}

export function MonthsOfYearOverview({
  year,
  events,
  budgetEntries,
  onSelectMonth,
}: {
  year: number;
  events: CalendarEvent[];
  budgetEntries: BudgetEntry[];
  onSelectMonth: (month: number) => void;
}) {
  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-3">{year} год по месяцам</div>
      <Header />
      {MONTH_NAMES.map((name, i) => {
        const m = i + 1;
        return (
          <Row
            key={m}
            label={name}
            income={computeMonthIncome(events, m, year)}
            expense={computeMonthExpense(budgetEntries, m, year)}
            onClick={() => onSelectMonth(m)}
          />
        );
      })}
    </Card>
  );
}

export function YearsOverview({
  years,
  events,
  budgetEntries,
  onSelectYear,
}: {
  years: number[];
  events: CalendarEvent[];
  budgetEntries: BudgetEntry[];
  onSelectYear: (year: number) => void;
}) {
  return (
    <Card>
      <div className="text-sm font-medium text-text-primary mb-3">По годам</div>
      <Header />
      {years.map((y) => {
        let income = 0;
        let expense = 0;
        for (let m = 1; m <= 12; m++) {
          income += computeMonthIncome(events, m, y);
          expense += computeMonthExpense(budgetEntries, m, y);
        }
        return <Row key={y} label={String(y)} income={income} expense={expense} onClick={() => onSelectYear(y)} />;
      })}
    </Card>
  );
}
