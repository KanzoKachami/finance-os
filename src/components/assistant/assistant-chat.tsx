"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button, Input } from "@/components/ui/form";
import type { AiQueryLogEntry } from "@/lib/queries/assistant";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Можно ли сейчас закрыть какой-то из долгов?",
  "Стоит ли сейчас откладывать в подушку или лучше гасить долг?",
  "Хватит ли денег до конца месяца?",
];

export function AssistantChat({ initialHistory }: { initialHistory: AiQueryLogEntry[] }) {
  const [messages, setMessages] = useState<Message[]>(() =>
    initialHistory.flatMap((h) => [
      { role: "user" as const, content: h.question },
      { role: "assistant" as const, content: h.answer },
    ])
  );
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(question: string) {
    if (!question.trim() || busy) return;
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      setMessages((prev) => [...prev, { role: "assistant", content: data.answer }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Ошибка: ${e instanceof Error ? e.message : "не удалось получить ответ"}` },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      <div className="flex-1 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <Card>
            <div className="flex items-center gap-2 text-sm text-text-primary mb-3">
              <Sparkles size={16} className="text-accent" />
              Спросите что угодно про свои финансы
            </div>
            <div className="text-xs text-text-muted mb-4">
              Ассистент отвечает на основе реальных цифр из приложения — долгов, счетов, календаря, целей.
            </div>
            <div className="flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-left text-xs text-text-secondary border border-border rounded-md px-3 py-2 hover:border-border-strong hover:text-text-primary transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-card px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-accent text-white"
                      : "bg-bg-surface border border-border text-text-secondary"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="bg-bg-surface border border-border rounded-card px-3.5 py-2.5 text-sm text-text-muted">
                  Думаю…
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-4 border-t border-border mt-4">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send(input);
          }}
          placeholder="Например: можно ли сейчас купить машину?"
          disabled={busy}
        />
        <Button onClick={() => send(input)} disabled={busy || !input.trim()}>
          <Send size={16} />
        </Button>
      </div>
    </div>
  );
}
