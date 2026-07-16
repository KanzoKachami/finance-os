"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/form";
import { createEvent, type NewEventInput } from "@/lib/queries/calendar";
import { getCalendarCategories, createCalendarCategory, type CalendarCategory } from "@/lib/queries/calendar-categories";
import { createClient } from "@/lib/supabase/client";
import { EventFormFields } from "@/components/calendar/event-form-fields";
import { todayLocalDateString } from "@/lib/date-utils";

const EMPTY: NewEventInput = {
  type: "",
  title: "",
  date: todayLocalDateString(),
  amount: 0,
  isRecurring: false,
};

export function NewEventForm({ onCreated }: { onCreated: () => void }) {
  const [supabase] = useState(() => createClient());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<NewEventInput>(EMPTY);
  const [categories, setCategories] = useState<CalendarCategory[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCalendarCategories(supabase).then((cats) => {
      setCategories(cats);
      if (cats.length > 0) setForm((f) => ({ ...f, type: f.type || cats[0].name }));
    });
  }, [supabase]);

  function update<K extends keyof NewEventInput>(key: K, value: NewEventInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleCategoryCreated(name: string, sign: 1 | -1) {
    const created = await createCalendarCategory(supabase, name, sign);
    setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
  }

  async function handleSubmit() {
    if (!form.title.trim() || !form.amount) {
      alert("Укажите название и сумму");
      return;
    }
    setBusy(true);
    try {
      await createEvent(supabase, form);
      setForm({ ...EMPTY, type: categories[0]?.name || "" });
      setOpen(false);
      onCreated();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при создании события");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="mb-6">
        + Добавить событие
      </Button>
    );
  }

  return (
    <Card className="mb-6">
      <EventFormFields form={form} update={update} categories={categories} onCategoryCreated={handleCategoryCreated} />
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
