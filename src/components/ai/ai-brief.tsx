"use client";

import { useEffect, useState, useCallback } from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import { todayLocalDateString } from "@/lib/date-utils";

type Section = "dashboard" | "debts" | "calendar" | "goals" | "map";

function cacheKey(section: Section) {
  return `ai-brief-${section}-${todayLocalDateString()}`;
}

export function AiBrief({ section }: { section: Section }) {
  const [brief, setBrief] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBrief = useCallback(
    async (force: boolean) => {
      const key = cacheKey(section);

      if (!force) {
        const cached = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
        if (cached) {
          setBrief(cached);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/ai/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ section }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Ошибка");
        setBrief(data.brief);
        window.localStorage.setItem(key, data.brief);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Не удалось получить AI Brief");
      } finally {
        setLoading(false);
      }
    },
    [section]
  );

  useEffect(() => {
    fetchBrief(false);
  }, [fetchBrief]);

  return (
    <div className="rounded-card border border-accent/30 bg-accent/5 p-4 mb-6">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-accent">
          <Sparkles size={14} />
          AI Brief
        </div>
        <button
          onClick={() => fetchBrief(true)}
          disabled={loading}
          className="text-text-muted hover:text-text-primary disabled:opacity-40"
          title="Обновить (использует ещё один запрос к лимиту)"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {loading && !brief && (
        <div className="text-sm text-text-muted">Анализирую данные…</div>
      )}
      {error && <div className="text-sm text-danger">{error}</div>}
      {brief && <div className="text-sm text-text-secondary leading-relaxed">{brief}</div>}
    </div>
  );
}
