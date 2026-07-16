"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button, Input } from "@/components/ui/form";
import { upsertTodayCheckin } from "@/lib/queries/checkins";
import { createClient } from "@/lib/supabase/client";

export function DailyCheckin({
  suggestedValue,
  alreadyCheckedInToday,
}: {
  suggestedValue: number;
  alreadyCheckedInToday: boolean;
}) {
  const [supabase] = useState(() => createClient());
  const [value, setValue] = useState(String(suggestedValue || ""));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(alreadyCheckedInToday);

  async function handleSubmit() {
    const num = Number(value);
    if (!num && num !== 0) return;
    setBusy(true);
    try {
      await upsertTodayCheckin(supabase, num);
      setDone(true);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении чек-ина");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-8">
      <div className="flex items-center justify-between mb-1">
        <div className="text-sm font-medium text-text-primary">Чек-ин на сегодня</div>
        {done && <span className="text-xs text-success">Зафиксировано ✓</span>}
      </div>
      <div className="text-xs text-text-muted mb-3">
        Одно число — сколько денег у вас сейчас в сумме по всем счетам. Занимает 5 секунд,
        но именно из истории этих чисел считается ваш реальный темп трат.
      </div>
      <div className="flex gap-2">
        <Input
          type="number"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setDone(false);
          }}
          className="max-w-xs"
        />
        <Button onClick={handleSubmit} disabled={busy}>
          {done ? "Обновить" : "Зафиксировать"}
        </Button>
      </div>
    </Card>
  );
}
