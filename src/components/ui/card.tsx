import clsx from "clsx";
import type { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "rounded-card border border-border bg-bg-surface p-5",
        className
      )}
      {...props}
    />
  );
}

export function MetricCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "danger" | "success" | "warning";
}) {
  const toneClass = {
    default: "text-text-primary",
    danger: "text-danger",
    success: "text-success",
    warning: "text-warning",
  }[tone];

  return (
    <Card>
      <div className="text-xs text-text-secondary mb-2">{label}</div>
      <div className={clsx("text-2xl font-mono tabular-nums", toneClass)}>
        {value}
      </div>
      {hint && <div className="text-xs text-text-muted mt-1.5">{hint}</div>}
    </Card>
  );
}
