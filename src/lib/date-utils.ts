/**
 * DateUtils — единственное место, где приложение переводит между
 * "YYYY-MM-DD" (как хранится в БД и приходит из <input type="date">)
 * и объектом Date.
 *
 * Причина существования этого файла: `new Date("2026-07-05")` по спецификации
 * JS парсится как UTC-полночь, а `new Date(2026, 6, 5)` — как локальная
 * полночь. Смешивание этих двух способов в одном вычислении и вызывало
 * сдвиг дат на день в Календаре. Всегда используйте функции ниже вместо
 * прямого `new Date(dateString)` / `date.toISOString().slice(0,10)`
 * для дат-без-времени.
 */

/** Строка "YYYY-MM-DD" → Date в локальной полночи (не UTC). */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Date → строка "YYYY-MM-DD" по локальным компонентам (не через toISOString/UTC). */
export function toLocalDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Сегодняшняя дата как "YYYY-MM-DD" в текущем часовом поясе выполнения кода. */
export function todayLocalDateString(): string {
  return toLocalDateString(new Date());
}
