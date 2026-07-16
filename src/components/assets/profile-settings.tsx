"use client";

import { useState } from "react";
import type { UserProfile } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button, Input, Label } from "@/components/ui/form";
import { updateProfile } from "@/lib/queries/profile";
import { createClient } from "@/lib/supabase/client";

export function ProfileSettings({ profile }: { profile: UserProfile }) {
  const [supabase] = useState(() => createClient());
  const [income, setIncome] = useState(String(profile.monthlyIncome || ""));
  const [cushion, setCushion] = useState(String(profile.safetyCushionTarget || ""));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setBusy(true);
    setSaved(false);
    try {
      await updateProfile(supabase, profile.id, {
        monthlyIncome: Number(income) || 0,
        safetyCushionTarget: Number(cushion) || 0,
      });
      setSaved(true);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка при сохранении");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-6">
      <div className="text-sm font-medium text-text-primary mb-3">Финансовые параметры</div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <Label>Доход в месяц, ₽</Label>
          <Input type="number" value={income} onChange={(e) => setIncome(e.target.value)} />
        </div>
        <div>
          <Label>Целевой размер подушки, ₽</Label>
          <Input type="number" value={cushion} onChange={(e) => setCushion(e.target.value)} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={busy}>
          Сохранить
        </Button>
        {saved && <span className="text-xs text-success">Сохранено</span>}
      </div>
    </Card>
  );
}
