import clsx from "clsx";
import type { InputHTMLAttributes, SelectHTMLAttributes, ButtonHTMLAttributes } from "react";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={clsx(
        "w-full rounded-md border border-border bg-bg-raised px-3 py-2 text-sm text-text-primary placeholder:text-text-muted",
        "focus:outline-none focus:border-border-strong focus:ring-1 focus:ring-accent",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={clsx(
        "w-full rounded-md border border-border bg-bg-raised px-3 py-2 text-sm text-text-primary",
        "focus:outline-none focus:border-border-strong focus:ring-1 focus:ring-accent",
        className
      )}
      {...props}
    />
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs text-text-secondary mb-1.5">{children}</label>;
}

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const variants = {
    primary: "bg-accent text-white hover:bg-accent/90",
    ghost: "bg-transparent text-text-secondary hover:bg-bg-raised hover:text-text-primary",
    danger: "bg-transparent text-danger hover:bg-danger/10",
  }[variant];

  return (
    <button
      className={clsx(
        "rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
        variants,
        className
      )}
      {...props}
    />
  );
}
