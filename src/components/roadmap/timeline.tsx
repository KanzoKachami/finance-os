import { Target, PiggyBank, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Milestone, MilestoneType } from "@/engine/roadmap-engine";

const TYPE_CONFIG: Record<MilestoneType, { icon: typeof Target; color: string }> = {
  goal: { icon: Target, color: "text-accent" },
  cushion: { icon: PiggyBank, color: "text-warning" },
  freedom: { icon: Trophy, color: "text-success" },
};

function monthsFromNow(date: Date): string {
  const days = Math.round((date.getTime() - Date.now()) / 86400000);
  if (days <= 0) return "сейчас";
  if (days < 30) return `через ${days} дн.`;
  const months = Math.round(days / 30.44);
  if (months < 12) return `через ${months} мес.`;
  const years = (months / 12).toFixed(1);
  return `через ~${years} г.`;
}

export function RoadmapTimeline({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) {
    return (
      <Card>
        <div className="text-sm text-text-muted">
          Пока не из чего построить карту — добавьте долги с минимальным платежом, цели или заполните
          подушку/чек-ины, чтобы появились прогнозные даты.
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="relative pl-6">
        <div className="absolute left-[7px] top-1 bottom-1 w-px bg-border" />
        {milestones.map((m, i) => {
          const { icon: Icon, color } = TYPE_CONFIG[m.type];
          const isFreedom = m.type === "freedom";
          return (
            <div key={i} className={`relative pb-6 last:pb-0`}>
              <div
                className={`absolute -left-6 w-3.5 h-3.5 rounded-full bg-bg-surface border-2 flex items-center justify-center ${
                  isFreedom ? "border-success" : "border-border"
                }`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${isFreedom ? "bg-success" : "bg-text-muted"}`} />
              </div>
              <div className="flex items-start gap-2.5">
                <Icon size={15} className={`${color} mt-0.5 shrink-0`} />
                <div>
                  <div className={`text-sm ${isFreedom ? "font-medium text-success" : "text-text-primary"}`}>
                    {m.title}
                  </div>
                  <div className="text-xs text-text-muted mt-0.5">
                    {m.date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
                    {monthsFromNow(m.date)}
                    {m.detail && ` · ${m.detail}`}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
