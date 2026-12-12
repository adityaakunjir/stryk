"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell, History, X, UserPlus, ChevronRight, ClipboardCheck,
  ShieldCheck, Mail, MapPin, Zap, ArrowRight, Trophy, UserSearch, type LucideIcon,
} from "lucide-react";
import { BallIcon } from "@/components/ball";
import { TabBar } from "@/components/tab-bar";
import { PlayerCardArt } from "@/components/player-card-art";
import { Button } from "@/components/ui/button";
import { Surface, SectionHeader } from "@/components/ui/surface";
import { CountUp, KickoffClock, TiltCard } from "@/components/motion-bits";
import { kickoffLabel, countdown, type FootballWeek, type WeekGame } from "@/lib/use-football-week";

const HUB: { href: string; title: string; sub: string; icon: LucideIcon | typeof BallIcon; tint: string }[] = [
  { href: "/matches", title: "Play", sub: "Open games near you", icon: BallIcon, tint: "rgba(255,255,255,0.08)" },
  { href: "/leaderboards", title: "Ranks", sub: "See where you stand", icon: Trophy, tint: "rgba(255,255,255,0.08)" },
  { href: "/search", title: "Scout", sub: "Find players to add", icon: UserSearch, tint: "rgba(255,255,255,0.08)" },
  { href: "/history", title: "History", sub: "Your results and stats", icon: History, tint: "rgba(255,255,255,0.08)" },
];

export type SquadFriend = { name: string; handle: string; ovr: number; pos: string; avatar: string };
type Todo = { key: string; href: string; label: string; detail: string; icon: LucideIcon };

export type HomeViewProps = {
  name: string;
  position: string;
  playStyle: string;
  rating: number;
  avatar?: string;
  stats: { label: string; value: number }[];
  matchesPlayed?: number;
  week: { data: FootballWeek | null; loading: boolean; error: boolean; reload: () => void };
  friends: SquadFriend[];
  friendRequests: number;
  progressionPoints: number;
  onOpenCard: () => void;
  onOpenProgression: () => void;
  squadOpen: boolean;
  onSquadOpenChange: (open: boolean) => void;
  now?: Date;
};

const XP_PER_LEVEL = 1000; // backend: level = xp // 1000 + 1

function tierFor(level: number) {
  if (level >= 16) return "Gold";
  if (level >= 6) return "Silver";
  return "Bronze";
}

function greetingFor(hour: number) {
  if (hour < 5) return "Late one";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const TIER_STYLE: Record<string, string> = {
  Gold: "border-gold/50 bg-[linear-gradient(180deg,rgba(238,215,156,0.22),rgba(210,172,94,0.08))] text-gold-soft",
  Silver: "border-white/25 bg-[linear-gradient(180deg,rgba(230,236,240,0.18),rgba(200,206,212,0.05))] text-[#E4E9EE]",
  Bronze: "border-[#C58B52]/45 bg-[linear-gradient(180deg,rgba(214,150,92,0.2),rgba(165,112,63,0.06))] text-[#E9B587]",
};

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/** STRYK Home: a daily hub. Presentational only; the page owns data and auth. */
export function HomeView({
  name, position, playStyle, rating, avatar, stats, matchesPlayed, week, friends,
  friendRequests, progressionPoints, onOpenCard, onOpenProgression, squadOpen, onSquadOpenChange, now,
}: HomeViewProps) {
  const firstName = name.split(" ")[0];
  const data = week.data;
  const xp = data?.xp ?? 0;
  const level = data?.level ?? Math.floor(xp / XP_PER_LEVEL) + 1;
  const xpInto = xp % XP_PER_LEVEL;
  const games = data?.matchesPlayed ?? matchesPlayed ?? 0;
  const next = data?.upcoming[0];

  const todos: Todo[] = [];
  if (data?.pendingInvites) {
    todos.push({ key: "invites", href: "/invites", icon: Mail, label: `${data.pendingInvites} match invite${data.pendingInvites === 1 ? "" : "s"}`, detail: "Accept or decline" });
  }
  if (friendRequests) {
    todos.push({ key: "friends", href: "/notifications", icon: UserPlus, label: `${friendRequests} friend request${friendRequests === 1 ? "" : "s"}`, detail: "Grow your squad" });
  }
  for (const action of data?.actions ?? []) {
    todos.push({
      key: action.kind + action.matchId,
      href: `/matches/${action.matchId}`,
      icon: action.kind === "verify" ? ShieldCheck : ClipboardCheck,
      label: action.label,
      detail: action.title,
    });
  }

  let subline = "";
  if (next) {
    const k = kickoffLabel(next.date);
    subline = `Next game ${k.days <= 1 ? k.day.toLowerCase() : k.day} at ${k.time}`;
  } else if (data) {
    subline = todos.length ? `${todos.length} thing${todos.length === 1 ? "" : "s"} need${todos.length === 1 ? "s" : ""} you` : "No game booked this week";
  }

  return (
    <main className="fixed inset-0 flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-contain text-ink">
      <div className="relative min-h-[100dvh] w-full max-w-md pb-[calc(96px+env(safe-area-inset-bottom))]">

        {/* Top bar */}
        <header className="s-topbar sticky top-0 z-30 flex items-center justify-between px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
          <img src="/stryk-wordmark.webp" alt="STRYK" width={134} height={16} className="h-4 w-auto" />
          <div className="flex items-center gap-1">
            <Link href="/history" aria-label="Match history" className="s-press grid size-11 place-items-center rounded-full s-glass-btn text-ink-2 hover:text-ink">
              <History size={22} strokeWidth={1.8} />
            </Link>
            <Link href="/notifications" aria-label={todos.length ? `Notifications, ${todos.length} new` : "Notifications"} className="s-press relative grid size-11 place-items-center rounded-full s-glass-btn text-ink-2 hover:text-ink">
              <Bell size={22} strokeWidth={1.8} />
              {todos.length > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-volt text-volt ring-2 ring-ground"><span className="s-live-dot absolute inset-0 size-full" /></span>}
            </Link>
          </div>
        </header>

        <div className="space-y-7 px-4 pt-2">
          {/* Greeting */}
          <div className="s-rise" style={stagger(0)}>
            <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-volt">
              {next && kickoffLabel(next.date).days === 0 ? <span className="s-live-dot" aria-hidden="true" /> : null}
              {next && kickoffLabel(next.date).days === 0 ? "Matchday" : (now ?? new Date()).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })}
            </p>
            <h1 className="mt-2 text-balance">
              <span className="block text-[15px] font-medium text-ink-2">{greetingFor((now ?? new Date()).getHours())},</span>
              <span className="s-display mt-1 block break-words text-[46px] text-ink">{firstName}</span>
            </h1>
            <p className="mt-2 h-5 text-[14px] text-ink-2">{subline}</p>
          </div>

          {/* Squad row */}
          <section aria-label="Your squad" className="s-rise -mx-4" style={stagger(1)}>
            <div className="s-no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              <Link href="/search" className="s-press flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5">
                <span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-volt/40 bg-volt/[0.06] text-volt">
                  <UserPlus size={22} />
                </span>
                <span className="text-[12px] text-ink-2">Add</span>
              </Link>
              {friends.map((f) => (
                <Link key={f.handle} href={`/player/${f.handle}`} className="s-press flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5">
                  <span className="relative rounded-full bg-[conic-gradient(from_200deg,rgba(255,255,255,0.9),rgba(255,255,255,0.15),var(--s-volt),rgba(255,255,255,0.9))] p-[2px]">
                    <img src={f.avatar} alt="" width={64} height={64} loading="lazy" className="size-[60px] rounded-full border-2 border-ground object-cover" />
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-gold/50 bg-[linear-gradient(180deg,#2B2414,#15110A)] px-1.5 text-[11px] font-bold leading-4 text-gold-soft tabular-nums">{f.ovr}</span>
                  </span>
                  <span className="w-full truncate text-center text-[12px] text-ink-2">{f.name.split(" ")[0]}</span>
                </Link>
              ))}
              {friends.length === 0 && (
                <p className="max-w-[230px] self-center text-[13px] leading-snug text-ink-3">Add friends to see their games and pick teams together.</p>
              )}
            </div>
          </section>

          {/* Your card */}
          <Surface className="s-rise s-stripes relative overflow-hidden p-4" style={stagger(2)}>
            <span aria-hidden="true" className="s-spotlight-gold pointer-events-none absolute -left-16 -top-10 size-72" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 size-56 rounded-full border border-white/[0.06]" />
            <div className="relative flex gap-4">
              <button type="button" onClick={() => onOpenCard()} aria-label="Open your player card" className="s-press w-[44%] shrink-0">
                <div className="s-float">
                  <TiltCard>
                    <PlayerCardArt name={name} rating={rating} position={position} playStyle={playStyle} avatar={avatar} stats={stats} foil="loop" />
                  </TiltCard>
                </div>
                <span aria-hidden="true" className="mx-auto mt-1 block h-2 w-3/4 rounded-[50%] bg-black/60 blur-[3px]" />
              </button>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className={`inline-flex h-6 w-fit items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold uppercase tracking-[0.12em] ${TIER_STYLE[tierFor(level)]}`}>{tierFor(level)} card</span>
                <h2 className="s-display mt-2 break-words text-[24px] text-ink">{name}</h2>
                <p className="mt-1 text-[13px] text-ink-2">{position} · {playStyle}</p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <HeroStat value={rating} label="OVR" accent />
                  <HeroStat value={games} label="Games" />
                  <HeroStat value={level} label="Level" />
                </div>
                <div className="mt-auto pt-4">
                  <div className="flex justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-ink-2">Level {level + 1}</span>
                    <span className="text-ink-3 tabular-nums">{data ? `${xpInto} / ${XP_PER_LEVEL} XP` : "– XP"}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/40 ring-1 ring-inset ring-white/[0.06]" role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={XP_PER_LEVEL} aria-valuenow={xpInto}>
                    <div className="h-full rounded-full transition-[width] duration-700 ease-snap" style={{ width: `${(xpInto / XP_PER_LEVEL) * 100}%` }}>
                      <div className="s-bar-fill s-grow-x h-full rounded-full shadow-[0_0_12px_color-mix(in_srgb,var(--s-volt)_60%,transparent)]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {progressionPoints > 0 && (
              <Button size="sm" className="s-shine relative mt-4 w-full" onClick={() => onOpenProgression()}>
                <Zap /> Spend {progressionPoints} upgrade point{progressionPoints === 1 ? "" : "s"}
              </Button>
            )}
          </Surface>

          {/* Hub tiles, like a game's main menu */}
          <nav aria-label="Quick actions" className="s-rise grid grid-cols-2 gap-3" style={stagger(3)}>
            {HUB.map(({ href, title, sub, icon: Icon, tint }, i) => (
              <Link key={href} href={href} className="s-press s-card group relative h-[116px] overflow-hidden rounded-[26px] p-4 transition-transform duration-200 ease-snap active:scale-[0.97]" style={{ "--i": i } as CSSProperties}>
                <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full" style={{ background: `radial-gradient(closest-side, ${tint}, transparent)` }} />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-4 -right-3 text-white/[0.07]"><Icon size={86} strokeWidth={1.4} /></span>
                <span className="relative grid size-9 place-items-center rounded-full s-glass-btn text-ink"><Icon size={18} strokeWidth={1.9} /></span>
                <span className="relative mt-3 block text-[16px] font-bold tracking-[-0.01em] text-ink">{title}</span>
                <span className="relative block truncate text-[12px] text-ink-3">{sub}</span>
              </Link>
            ))}
          </nav>

          {/* Needs you */}
          {todos.length > 0 && (
            <section className="s-rise" style={stagger(4)}>
              <SectionHeader title="Needs you" count={todos.length} />
              <Surface className="divide-y divide-line overflow-hidden">
                {todos.map(({ key, href, icon: Icon, label, detail }) => (
                  <Link key={key} href={href} className="s-press flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-white/[0.03]">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full s-glass-btn text-volt"><Icon size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-ink">{label}</span>
                      <span className="block truncate text-[13px] text-ink-3">{detail}</span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-ink-3" />
                  </Link>
                ))}
              </Surface>
            </section>
          )}

          {/* Next game */}
          <section className="s-rise" style={stagger(4)}>
            <SectionHeader
              title="Your next game"
              action={data && data.upcoming.length > 1 ? <Link href="/matches" className="py-2 text-[13px] font-semibold text-volt">All {data.upcoming.length}</Link> : null}
            />
            {week.loading && !data ? (
              <div className="h-[184px] s-skel rounded-3xl" />
            ) : week.error && !data ? (
              <WeekError onRetry={week.reload} />
            ) : next ? (
              <NextGameCard game={next} />
            ) : (
              <Surface className="s-stripes relative overflow-hidden p-5">
                <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full border-2 border-white/[0.06]" />
                <p className="s-display text-[26px]">Nothing booked yet</p>
                <p className="mt-1 text-[14px] leading-snug text-ink-2">Join an open game this week, or host one for your squad.</p>
                <div className="mt-4 flex gap-2">
                  <Button asChild size="sm" className="flex-1"><Link href="/matches">Find a game</Link></Button>
                  <Button asChild size="sm" variant="outline" className="flex-1"><Link href="/matches">Host a game</Link></Button>
                </div>
              </Surface>
            )}
            {data && data.upcoming.length > 1 && (
              <Surface className="mt-3 divide-y divide-line overflow-hidden">
                {data.upcoming.slice(1, 3).map((g) => <GameRow key={g.id} game={g} mine />)}
              </Surface>
            )}
          </section>

          {/* Open games */}
          {data && (
            <section className="s-rise" style={stagger(5)}>
              <SectionHeader title="Open games this week" action={<Link href="/matches" className="py-2 text-[13px] font-semibold text-volt">See all</Link>} />
              {data.available.length ? (
                <Surface className="divide-y divide-line overflow-hidden">
                  {data.available.map((g) => <GameRow key={g.id} game={g} />)}
                </Surface>
              ) : (
                <Surface className="p-5 text-[14px] text-ink-2">
                  No open games with spots this week. <Link href="/matches" className="font-semibold text-volt">Host one</Link> and invite your squad.
                </Surface>
              )}
            </section>
          )}
        </div>
      </div>

      <TabBar onSquad={() => onSquadOpenChange(true)} />

      {/* Squad sheet */}
      <AnimatePresence>
        {squadOpen && (
          <motion.div key="squad" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={() => onSquadOpenChange(false)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Your squad"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-[28px] border-t border-line bg-surface px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[20px] font-semibold">Your squad <span className="text-ink-3 tabular-nums">{friends.length || ""}</span></h2>
                <button type="button" onClick={() => onSquadOpenChange(false)} aria-label="Close" className="s-press grid size-10 place-items-center rounded-full bg-white/[0.06] text-ink-2">
                  <X size={18} />
                </button>
              </div>
              <div className="-mx-4 flex-1 overflow-y-auto px-4">
                {friends.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line-strong p-6 text-center text-[14px] text-ink-2">No friends yet. Add players you play with to build your squad.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {friends.map((f) => (
                      <li key={f.handle}>
                        <Link href={`/player/${f.handle}`} className="s-press flex min-h-16 items-center gap-3 py-2.5">
                          <img src={f.avatar} alt="" width={44} height={44} loading="lazy" className="size-11 rounded-full border border-line object-cover" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-semibold">{f.name}</span>
                            <span className="block text-[13px] text-ink-3">{f.pos} · @{f.handle}</span>
                          </span>
                          <span className="font-display text-[22px] leading-none tabular-nums">{f.ovr}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Button asChild className="mt-4 w-full">
                <Link href="/search"><UserPlus /> {friends.length ? "Add more friends" : "Find friends"}</Link>
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function HeroStat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <div className={`font-display text-[32px] leading-none ${accent ? "s-volt-text" : "text-ink"}`}>
        <CountUp value={value} />
      </div>
      <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3">{label}</div>
    </div>
  );
}

/** The next game as a matchday ticket: pitch markings, notched edges, live clock on the day. */
function NextGameCard({ game }: { game: WeekGame }) {
  const k = kickoffLabel(game.date);
  const soon = k.days <= 1 && !countdown(game.date).includes("day");
  return (
    <Link href={`/matches/${game.id}`} className="s-press s-btn-volt relative block overflow-hidden rounded-[28px] p-5 text-volt-ink">
      <svg aria-hidden="true" viewBox="0 0 200 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full text-volt-ink/[0.11]" fill="none" stroke="currentColor" strokeWidth="1.2">
        <rect x="6" y="6" width="188" height="108" rx="4" />
        <line x1="140" y1="6" x2="140" y2="114" />
        <circle cx="140" cy="60" r="22" />
        <rect x="170" y="34" width="24" height="52" />
      </svg>
      <span aria-hidden="true" className="absolute -left-3 top-[58%] size-6 rounded-full bg-ground" />
      <span aria-hidden="true" className="absolute -right-3 top-[58%] size-6 rounded-full bg-ground" />
      <span aria-hidden="true" className="absolute inset-x-6 top-[calc(58%+11px)] border-t-2 border-dashed border-volt-ink/15" />
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-volt-ink px-2.5 py-1 text-[12px] font-bold text-volt">
          {soon ? <span className="s-live-dot size-1.5" aria-hidden="true" /> : null}
          {soon ? `Kicks off ${countdown(game.date)}` : "You're in"}
        </span>
        <span className="rounded-full border border-volt-ink/20 px-2.5 py-0.5 text-[12px] font-bold">{game.format}</span>
      </div>
      <p className="s-display relative mt-4 text-[36px]">{k.day} · {k.time}</p>
      {soon ? (
        <p className="relative mt-1 text-[13px] font-bold uppercase tracking-[0.14em] opacity-70">
          Countdown <KickoffClock iso={game.date} className="font-display text-[18px] tracking-[0.06em] opacity-100" />
        </p>
      ) : null}
      <p className="relative mt-5 break-words text-[17px] font-extrabold leading-snug">{game.title}</p>
      <p className="relative mt-1 flex items-center gap-1 text-[14px] opacity-75"><MapPin size={14} className="shrink-0" /><span className="truncate">{game.location}</span></p>
      <span className="relative mt-4 flex items-center justify-between gap-2 text-[14px] font-extrabold">
        <span className="inline-flex items-center gap-1">Open game <ArrowRight size={16} /></span>
        {game.spotsLeft > 0 ? <span className="text-[13px] font-bold opacity-70">{game.spotsLeft} spot{game.spotsLeft === 1 ? "" : "s"} left</span> : <span className="text-[13px] font-bold opacity-70">Full squad</span>}
      </span>
    </Link>
  );
}

function GameRow({ game, mine }: { game: WeekGame; mine?: boolean }) {
  const k = kickoffLabel(game.date);
  const tight = !mine && game.spotsLeft <= 2;
  return (
    <Link href={`/matches/${game.id}`} className="s-press flex min-h-[76px] items-center gap-3 px-4 py-3 hover:bg-white/[0.03]">
      <span className="flex w-12 shrink-0 flex-col items-center overflow-hidden rounded-2xl border border-line-strong bg-black/40">
        <span className="w-full bg-volt/[0.14] py-0.5 text-center text-[10px] font-bold uppercase tracking-wider text-volt">{k.weekday}</span>
        <span className="py-1 font-display text-[24px] leading-none tabular-nums">{k.dayOfMonth}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold">{game.title}</span>
        <span className="block truncate text-[13px] text-ink-3">{k.time} · {game.location}</span>
        <span className="mt-1 inline-flex h-5 items-center rounded-md bg-white/[0.06] px-1.5 text-[11px] font-bold text-ink-2">{game.format}</span>
      </span>
      {mine ? (
        <ChevronRight size={18} className="shrink-0 text-ink-3" />
      ) : (
        <span className={tight ? "shrink-0 rounded-full bg-volt px-2.5 py-1 text-[12px] font-bold text-volt-ink tabular-nums shadow-[0_4px_14px_-4px_color-mix(in_srgb,var(--s-volt)_70%,transparent)]" : "shrink-0 rounded-full border border-line bg-white/[0.05] px-2.5 py-1 text-[12px] font-semibold text-ink-2 tabular-nums"}>
          {game.spotsLeft} left
        </span>
      )}
    </Link>
  );
}

function WeekError({ onRetry }: { onRetry: () => void }) {
  return (
    <Surface role="alert" className="flex items-center justify-between gap-3 p-4">
      <p className="text-[14px] text-ink-2">Couldn&apos;t load your games.</p>
      <Button size="sm" variant="ghost" onClick={onRetry}>Retry</Button>
    </Surface>
  );
}
