"use client";

import Link from "next/link";
import { useState } from "react";
import { User, LogOut, ChevronRight, Bell, Loader2, Zap, IdCard, History, Repeat, Smartphone, type LucideIcon } from "lucide-react";
import { usePlayer } from "@/components/player-context";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import { ProgressionSpend } from "@/components/progression-spend";
import { TabBar } from "@/components/tab-bar";
import { Surface, ScreenTitle } from "@/components/ui/surface";

type Row = { icon: LucideIcon; label: string; meta: string; href?: string; onClick?: () => void };

function RowItem({ icon: Icon, label, meta, href, onClick }: Row) {
  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.06] text-ink"><Icon size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{label}</span>
        <span className="block truncate text-[13px] text-ink-3">{meta}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-ink-3" />
    </>
  );
  const cls = "s-press flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.03]";
  return href ? <Link href={href} className={cls}>{body}</Link> : <button type="button" onClick={onClick} className={cls}>{body}</button>;
}

export default function SettingsPage() {
  const { playerData, resetPlayerData } = usePlayer();
  const { signOut } = useAuth();

  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showProgressionModal, setShowProgressionModal] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      resetPlayerData();
      await signOut({ redirectUrl: "/" });
    } catch {
      toast.error("Failed to sign out. Please try again.");
      setIsSigningOut(false);
    }
  };

  const name = playerData.fullName || "Player";
  const rating = playerData.rating || 60;

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: "You",
      rows: [
        ...(playerData.username ? [{ icon: IdCard, label: "Your player card", meta: "See your public card and stats", href: `/player/${playerData.username}` }] : []),
        { icon: User, label: "Edit profile", meta: "Name, photo and position", href: "/identity" },
        { icon: Zap, label: "Upgrade points", meta: "Spend points on your attributes", onClick: () => setShowProgressionModal(true) },
      ],
    },
    {
      title: "Football",
      rows: [
        { icon: History, label: "Match history", meta: "Results and your stats", href: "/history" },
        { icon: Repeat, label: "Weekly games", meta: "Games that repeat every week", href: "/recurring" },
        { icon: Bell, label: "Notifications", meta: "Invites, requests and reminders", href: "/notifications" },
      ],
    },
    {
      title: "App",
      rows: [{ icon: Smartphone, label: "Install STRYK", meta: "Add it to your home screen", href: "/install" }],
    },
  ];

  return (
    <main className="fixed inset-0 flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-contain bg-ground text-ink">
      <div className="relative min-h-[100dvh] w-full max-w-md pb-[calc(96px+env(safe-area-inset-bottom))]">
        <header className="sticky top-0 z-30 bg-ground px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
          <ScreenTitle title="Profile" />
        </header>

        <div className="space-y-6 px-4 pt-1">
          <Surface className="s-rise flex items-center gap-4 p-4">
            <div className="relative shrink-0">
              {playerData.avatar ? (
                <img src={playerData.avatar} alt="" width={64} height={64} className="size-16 rounded-full border border-line-strong object-cover" />
              ) : (
                <span className="grid size-16 place-items-center rounded-full bg-white/[0.06] text-ink-3"><User size={24} /></span>
              )}
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-gold/40 bg-raised px-1.5 font-display text-[14px] leading-5 text-gold-soft tabular-nums">{rating}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[20px] font-semibold leading-tight">{name}</p>
              {playerData.username && <p className="truncate text-[14px] text-ink-3">@{playerData.username}</p>}
              <p className="mt-1 text-[13px] text-ink-2">{playerData.position || "CAM"} · {playerData.playStyle || "Playmaker"}</p>
            </div>
          </Surface>

          {groups.map((group, i) => (
            <section key={group.title} className="s-rise" style={{ "--i": i + 1 } as React.CSSProperties}>
              <h2 className="mb-2 px-1 text-[13px] font-medium text-ink-3">{group.title}</h2>
              <Surface className="divide-y divide-line overflow-hidden">
                {group.rows.map((row) => <RowItem key={row.label} {...row} />)}
              </Surface>
            </section>
          ))}

          <Surface className="overflow-hidden">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="s-press flex min-h-14 w-full items-center justify-center gap-2 px-4 text-[15px] font-semibold text-live hover:bg-live/[0.06] disabled:opacity-50"
            >
              {isSigningOut ? <Loader2 className="animate-spin" size={18} /> : <LogOut size={18} />}
              Sign out
            </button>
          </Surface>
        </div>
      </div>

      <TabBar />
      <ProgressionSpend isOpen={showProgressionModal} onClose={() => setShowProgressionModal(false)} />
    </main>
  );
}
