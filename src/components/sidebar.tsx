"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Landmark,
  CalendarDays,
  Wallet,
  Target,
  PiggyBank,
  BarChart3,
  Sparkles,
  Map,
  LogOut,
} from "lucide-react";
import clsx from "clsx";
import { createClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/", label: "Дашборд", icon: LayoutDashboard },
  { href: "/debts", label: "Долги", icon: Landmark },
  { href: "/calendar", label: "Календарь", icon: CalendarDays },
  { href: "/budget", label: "Бюджет", icon: Wallet },
  { href: "/goals", label: "Цели", icon: Target },
  { href: "/assets", label: "Активы", icon: PiggyBank },
  { href: "/analytics", label: "Аналитика", icon: BarChart3 },
  { href: "/map", label: "Финансовая карта", icon: Map },
  { href: "/assistant", label: "AI Ассистент", icon: Sparkles },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-60 shrink-0 border-r border-border bg-bg-surface flex flex-col h-screen sticky top-0">
      <div className="px-5 py-6">
        <span className="text-sm font-medium text-text-primary tracking-tight">
          Finance OS
        </span>
      </div>
      <nav className="flex-1 px-3 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-bg-raised text-text-primary"
                  : "text-text-secondary hover:bg-bg-raised hover:text-text-primary"
              )}
            >
              <Icon size={16} strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="px-3 py-4 border-t border-border">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-bg-raised hover:text-text-primary transition-colors"
        >
          <LogOut size={16} strokeWidth={1.75} />
          Выйти
        </button>
      </div>
    </aside>
  );
}
