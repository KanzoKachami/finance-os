"use client";

import { useState, useEffect } from "react";
import type { CalendarEvent } from "@/lib/types";
import { updateEvent, deleteEvent, type NewEventInput } from "@/lib/queries/calendar";
import { getCalendarCategories, createCalendarCategory, type CalendarCategory } from "@/lib/queries/calendar-categories";
import { createClient } from "@/lib/supabase/client";
import { EventFormFields } from "@/components/calendar/event-form-fields";
import { Button } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { parseLocalDate } from "@/lib/date-utils";

export function EventRow({
  event,
  sourceId,
  onChange,
}: {
  /** Событие для отображения — может быть конкретным вхождением повторяющейся серии. */
  event: CalendarEvent;
  /** id исходной записи в БД — именно её редактируем/удаляем (вся серия целиком). */
  sourceId: string;
  onChange: () => void;
}) {
  const [supabase] = useState(() => createClient());
  const [editing, setEditing] = useState(false);
  const [categories, setCategories] = useState<CalendarCategory[]>([]);
  const [form, setForm] = useState<NewEventInput>({
    type: event.type,
    title: event.title,
    date: event.date,
    amount: event.amount,
    isRecurring: event.isRecurring,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing) getCalendarCategories(supabase).then(setCategories);
  }, [editing, supabase]);

  function update<K extends keyof NewEventInput>(key: K, value: NewEventInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleCategoryCreated(name: string, sign: 1 | -1) {
    const created = await createCalendarCategory(supabase, name, sign);
    setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
  }

  async function handleSave() {
    if (!form.title.trim() || !form.amount) {
      alert("Укажите название и сумму");
      return;
    }
    setBusy(true);
    try {
      await updateEvent(supabase, sourceId, form);
      setEditing(false);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const warning = event.isRecurring
      ? "Событие повторяющееся — удалится вся серия, включая прошлые и будущие месяцы. Удалить?"
      : "Удалить событие?";
    if (!confirm(warning)) return;
    setBusy(true);
    try {
      await deleteEvent(supabase, sourceId);
      onChange();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при удалении");
    } finally {
      setBusy(false);
    }
  }

  const isFromDebt = sourceId.startsWith("debt-");

  if (editing) {
    return (
      <Card className="mb-2">
        <EventFormFields
          form={form}
          update={update}
          categories={categories}
          onCategoryCreated={handleCategoryCreated}
        />
        <div className="flex gap-2">
          <Button onClick={handleSave} disabled={busy} className="text-xs px-2 py-1">
            Сохранить
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)} className="text-xs px-2 py-1">
            Отмена
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0 text-sm">
      <div>
        <span className="text-text-primary">{event.title}</span>
        <span className="text-text-muted ml-2 text-xs">
          {parseLocalDate(event.date).toLocaleDateString("ru-RU")} · {event.type}
          {event.isRecurring && " · ежемесячно"}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className={`font-mono text-xs ${event.amount >= 0 ? "text-success" : "text-text-secondary"}`}>
          {event.amount >= 0 ? "+" : ""}
          {event.amount.toLocaleString("ru-RU")} ₽
        </span>
        {isFromDebt ? (
          <a href="/debts" className="text-xs text-text-muted hover:text-accent">
            из «Долги»
          </a>
        ) : (
          <>
            <button onClick={() => setEditing(true)} className="text-xs text-text-muted hover:text-text-primary">
              изменить
            </button>
            <button onClick={handleDelete} className="text-xs text-text-muted hover:text-danger">
              ✕
            </button>
          </>
        )}
      </div>
    </div>
  );
}
