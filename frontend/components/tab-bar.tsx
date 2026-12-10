"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CircleDot, Trophy, Users, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = { key: string; label: string; href: string; icon: LucideIcon; match: (path: string) => boolean };

const TABS: Tab[] = [
  { key: "home", label: "Home", href: "/home", icon: Home, match: (p) => p === "/home" },
  { key: "play", label: "Play", href: "/matches", icon: CircleDot, match: (p) => p.startsWith("/matches") || p.startsWith("/lobbies") },
  { key: "ranks", label: "Ranks", href: "/leaderboards", icon: Trophy, match: (p) => p.startsWith("/leaderboards") },
  { key: "squad", label: "Squad", href: "/home#squad", icon: Users, match: () => false },
  { key: "profile", label: "Profile", href: "/settings", icon: User, match: (p) => p.startsWith("/settings") },
];

/**
 * The one bottom navigation for STRYK. Fixed to the thumb zone, safe-area aware,
 * no backdrop blur (cheap on mid-range phones).
 */
export function TabBar({ onSquad, badges }: { onSquad?: () => void; badges?: Partial<Record<string, boolean>> }) {
  const pathname = usePathname() ?? "/";
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-line bg-ground"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid h-[68px] grid-cols-5">
        {TABS.map(({ key, label, href, icon: Icon, match }) => {
          const active = match(pathname);
          const content = (
            <>
              <span className="relative">
                <Icon size={22} strokeWidth={active ? 2.2 : 1.7} aria-hidden="true" />
                {badges?.[key] && <span className="absolute -right-1 -top-0.5 size-2 rounded-full bg-volt ring-2 ring-ground" />}
              </span>
              <span className="text-[10px] font-semibold tracking-wide">{label}</span>
              <span className={cn("h-1 w-4 rounded-full transition-colors", active ? "bg-volt" : "bg-transparent")} />
            </>
          );
          const cls = cn(
            "s-press flex h-full w-full flex-col items-center justify-center gap-1 pt-1",
            active ? "text-ink" : "text-ink-3",
          );
          return (
            <li key={key}>
              {key === "squad" && onSquad ? (
                <button type="button" onClick={onSquad} className={cls} aria-label={label}>
                  {content}
                </button>
              ) : (
                <Link href={href} className={cls} aria-current={active ? "page" : undefined}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
