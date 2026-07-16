import type { CalendarEvent, Debt } from "@/lib/types";
import { parseLocalDate, toLocalDateString } from "@/lib/date-utils";

/**
 * CalendarEngine — превращает единичные записи "повторяется ежемесячно"
 * в конкретные даты в заданном диапазоне. ForecastEngine и BurnRateEngine
 * используют результат этой функции, а не сырые записи из БД.
 */

/**
 * Строит "виртуальные" события платежей по долгам — НЕ сохраняются в БД.
 * Долг остаётся единственным источником правды о своём платеже (сумма,
 * дата — те же поля, что видны в разделе «Долги»); Календарь только
 * показывает их, не дублируя и не расходясь с источником. Если бы мы
 * материализовали их как обычные calendar_events, редактирование в двух
 * местах могло бы разойтись — здесь разойтись нечему, значение всегда
 * берётся из самого долга.
 */
/** Служебный тип для виртуальных событий из долгов — не пересекается с именами обычных категорий. */
export const DEBT_PAYMENT_TYPE = "__debt_payment__";

export function buildDebtPaymentEvents(debts: Debt[]): CalendarEvent[] {
  return debts
    .filter((d) => d.status !== "closed" && d.nextPaymentDue && d.minPayment > 0)
    .map((d) => ({
      id: `debt-${d.id}`,
      type: DEBT_PAYMENT_TYPE,
      title: `Платёж: ${d.title}`,
      date: d.nextPaymentDue as string,
      amount: -d.minPayment,
      isRecurring: true,
    }));
}

/**
 * Развёрнутое вхождение события. sourceId — id исходной записи в БД (нужен,
 * чтобы редактирование/удаление конкретного дня в календаре знало, какой
 * шаблон менять — при повторяющихся событиях правится вся серия целиком).
 */
export interface ExpandedEvent extends CalendarEvent {
  sourceId: string;
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function expandRecurringEvents(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date
): ExpandedEvent[] {
  const result: ExpandedEvent[] = [];

  for (const event of events) {
    const originalDate = parseLocalDate(event.date);

    if (!event.isRecurring) {
      if (originalDate >= rangeStart && originalDate <= rangeEnd) {
        result.push({ ...event, sourceId: event.id });
      }
      continue;
    }

    // Предполагаем ежемесячную периодичность — это покрывает зарплату, ипотеку,
    // коммуналку. Если понадобится другая периодичность (еженедельно/ежегодно),
    // здесь единственное место, которое нужно расширить.
    let occurrence = new Date(originalDate);
    // Отматываем/докручиваем до первого вхождения внутри диапазона
    while (occurrence < rangeStart) occurrence = addMonths(occurrence, 1);
    while (occurrence > rangeEnd) occurrence = addMonths(occurrence, -1);

    let cursor = occurrence;
    // идём назад до границы, потом вперёд, чтобы не пропустить вхождение на стыке
    while (cursor >= rangeStart) cursor = addMonths(cursor, -1);
    cursor = addMonths(cursor, 1);

    while (cursor <= rangeEnd) {
      if (cursor >= rangeStart) {
        const dateStr = toLocalDateString(cursor);
        result.push({
          ...event,
          id: `${event.id}-${dateStr}`,
          sourceId: event.id,
          date: dateStr,
        });
      }
      cursor = addMonths(cursor, 1);
    }
  }

  return result.sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime());
}

/** Сумма всех известных плановых движений денег внутри диапазона дат (для очистки BurnRate от шума). */
export function knownNetFlow(events: CalendarEvent[], rangeStart: Date, rangeEnd: Date): number {
  const expanded = expandRecurringEvents(events, rangeStart, rangeEnd);
  return expanded.reduce((sum, e) => sum + e.amount, 0);
}
