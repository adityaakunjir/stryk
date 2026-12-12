"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Trophy, Users, User, type LucideIcon } from "lucide-react";
import { BallIcon } from "@/components/ball";
import { cn } from "@/lib/utils";

type Tab = { key: string; label: string; href: string; icon: LucideIcon; match: (path: string) => boolean };

const LEFT: Tab[] = [
  { key: "home", label: "Home", href: "/home", icon: Home, match: (p) => p === "/home" },
  { key: "ranks", label: "Ranks", href: "/leaderboards", icon: Trophy, match: (p) => p.startsWith("/leaderboards") },
];
const RIGHT: Tab[] = [
  { key: "squad", label: "Squad", href: "/home#squad", icon: Users, match: () => false },
  { key: "profile", label: "Profile", href: "/settings", icon: User, match: (p) => p.startsWith("/settings") },
];
const isPlay = (p: string) => p.startsWith("/matches") || p.startsWith("/lobbies");

/**
 * The one bottom navigation for STRYK: a floating dock with the Play ball
 * raised in the thumb's centre. No backdrop blur (cheap on mid-range phones).
 */
export function TabBar({ onSquad, badges }: { onSquad?: () => void; badges?: Partial<Record<string, boolean>> }) {
  const pathname = usePathname() ?? "/";
  const playActive = isPlay(pathname);

  const item = ({ key, label, href, icon: Icon, match }: Tab) => {
    const active = match(pathname);
    const content = (
      <>
        <span className="relative grid h-8 w-12 place-items-center">
          {active && <span aria-hidden="true" className="s-pop absolute inset-0 rounded-full bg-volt/[0.14]" />}
          <Icon size={21} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" className="relative" />
          {badges?.[key] && <span className="absolute right-2 top-0.5 size-2 rounded-full bg-volt ring-2 ring-[#0d140f]" />}
        </span>
        <span className={cn("text-[10px] tracking-wide", active ? "font-bold" : "font-semibold")}>{label}</span>
      </>
    );
    const cls = cn("s-press flex h-full w-full flex-col items-center justify-center gap-0.5", active ? "text-volt" : "text-ink-3 hover:text-ink-2");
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
  };

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3"
      style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
    >
      <ul className="s-dock pointer-events-auto grid h-16 grid-cols-5 rounded-[26px]">
        {LEFT.map(item)}
        <li className="relative">
          <Link
            href="/matches"
            aria-label="Play"
            aria-current={playActive ? "page" : undefined}
            className="s-press absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-[38%] flex-col items-center gap-1"
          >
            <span className={cn("s-dock-ball relative grid size-[58px] place-items-center rounded-full text-volt-ink", !playActive && "s-dock-ring")}>
              <span key={playActive ? "on" : "off"} className={playActive ? "s-spin-once" : undefined}>
                <BallIcon size={30} strokeWidth={1.7} />
              </span>
            </span>
            <span className={cn("text-[10px] tracking-wide", playActive ? "font-bold text-volt" : "font-semibold text-ink-2")}>Play</span>
          </Link>
        </li>
        {RIGHT.map(item)}
      </ul>
    </nav>
  );
}
