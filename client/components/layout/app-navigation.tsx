"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Network,
  UserCheck,
} from "lucide-react";

import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";

const navigationItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/matches",
    label: "Matches",
    icon: Network,
  },
  {
    href: "/requests",
    label: "Requests",
    icon: UserCheck,
  },
  {
    href: "/chat",
    label: "Messages",
    icon: MessageCircle,
  },
];

export function AppNavigation() {
  const pathname = usePathname();
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <nav className="mb-8 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 md:flex-row md:items-center md:justify-between">
      <Link
        className="text-sm font-semibold tracking-[0.22em] text-sky-300"
        href="/dashboard"
      >
        SPINX
      </Link>

      <div className="flex flex-wrap items-center gap-1">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                isActive
                  ? "bg-sky-300 text-slate-950"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              )}
              href={item.href}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-slate-400 sm:inline">
          {user?.name}
        </span>

        <button
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-rose-400/10 hover:text-rose-200"
          type="button"
          onClick={() => void handleLogout()}
        >
          <LogOut className="size-4" />
          Log out
        </button>
      </div>
    </nav>
  );
}