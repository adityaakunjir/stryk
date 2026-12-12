"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Crown, Medal, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { TabBar } from "@/components/tab-bar";
import { Button } from "@/components/ui/button";
import { Surface, Chip, ScreenTitle } from "@/components/ui/surface";
import { CountUp } from "@/components/motion-bits";

type Category = "ovr" | "xp" | "goals" | "assists" | "cleanSheets";
type Timeframe = "allTime" | "monthly" | "weekly";

type LeaderboardEntry = {
  rank: number;
  userId: string;
  username: string;
  fullName?: string | null;
  avatarUrl?: string | null;
  position?: string | null;
  playStyle?: string | null;
  cardFrame: "bronze" | "silver" | "gold" | string;
  level: number;
  OVR: number;
  xp: number;
  careerGoals: number;
  careerAssists: number;
  careerCleanSheets: number;
  matchesPlayed: number;
  verifiedMatchesCount: number;
  stats: { category: string; value: number };
};

type MeResponse = {
  success: boolean;
  myRank: number | null;
  totalPlayers: number;
  rankMovement: number;
  data: LeaderboardEntry[];
  me: LeaderboardEntry & { rank: number | null };
};

const categories: { id: Category; label: string }[] = [
  { id: "ovr", label: "Overall" },
  { id: "xp", label: "XP" },
  { id: "goals", label: "Goals" },
  { id: "assists", label: "Assists" },
  { id: "cleanSheets", label: "Clean sheets" },
];

const timeframes: { id: Timeframe; label: string }[] = [
  { id: "allTime", label: "All time" },
  { id: "monthly", label: "This month" },
  { id: "weekly", label: "This week" },
];

const categoryLabels: Record<Category, string> = {
  ovr: "OVR",
  xp: "XP",
  goals: "Goals",
  assists: "Ast",
  cleanSheets: "CS",
};

export default function LeaderboardsPage() {
  const [category, setCategory] = useState<Category>("ovr");
  const [timeframe, setTimeframe] = useState<Timeframe>("allTime");
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadLeaderboard() {
      setLoading(true);
      setError(false);
      try {
        const params = new URLSearchParams({ category, timeframe, limit: "50" });
        const [boardRes, meRes] = await Promise.all([
          fetch(`/api/leaderboard?${params.toString()}`, { cache: "no-store" }),
          fetch(`/api/leaderboard/me?${params.toString()}`, { cache: "no-store" }),
        ]);
        const boardJson = await boardRes.json();
        const meJson = await meRes.json();
        if (!boardRes.ok || !boardJson.success) throw new Error("leaderboard");
        if (!cancelled) {
          setPlayers(boardJson.data || []);
          setMe(meRes.ok && meJson.success ? meJson : null);
        }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadLeaderboard();
    return () => {
      cancelled = true;
    };
  }, [category, timeframe]);

  const topThree = players.slice(0, 3);
  const listPlayers = players.slice(3);
  const currentUserId = me?.me?.userId;
  const hasPodium = topThree.length >= 3;

  const podiumSlots = useMemo(() => {
    if (!hasPodium) return [];
    return [topThree[1], topThree[0], topThree[2]];
  }, [hasPodium, topThree]);

  return (
    <main className="fixed inset-0 flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-contain text-ink">
      <div className="relative min-h-[100dvh] w-full max-w-md pb-[calc(176px+env(safe-area-inset-bottom))]">
        <header className="s-topbar sticky top-0 z-30  px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
          <ScreenTitle title="Ranks" />
          <div role="tablist" aria-label="Rank by" className="s-no-scrollbar -mx-4 mt-2 flex gap-5 overflow-x-auto border-b border-line px-4">
            {categories.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={category === tab.id}
                onClick={() => setCategory(tab.id)}
                className={cn("relative shrink-0 pb-2.5 pt-1 text-[14px] font-semibold transition-colors", category === tab.id ? "text-ink" : "text-ink-3 hover:text-ink-2")}
              >
                {tab.label}
                {category === tab.id && <span className="s-pop absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-volt shadow-[0_0_10px_rgba(212,248,41,0.8)]" />}
              </button>
            ))}
          </div>
          <div className="s-no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {timeframes.map((pill) => (
              <Chip key={pill.id} selected={timeframe === pill.id} onClick={() => setTimeframe(pill.id)}>{pill.label}</Chip>
            ))}
          </div>
        </header>

        <div className="px-4 pt-2">
          {loading ? (
            <div className="space-y-3" role="status" aria-label="Loading ranks">
              <div className="h-64 s-skel rounded-3xl" />
              <div className="h-80 s-skel rounded-3xl" />
            </div>
          ) : error ? (
            <Surface role="alert" className="px-6 py-8 text-center">
              <Medal className="mx-auto text-ink-3" size={32} />
              <p className="mt-3 text-[17px] font-semibold">Couldn&apos;t load ranks</p>
              <Button size="sm" variant="outline" className="mt-4" onClick={() => window.location.reload()}>Try again</Button>
            </Surface>
          ) : (
            <>
              {hasPodium ? (
                <Surface className="s-rise s-stripes relative overflow-hidden px-3 pb-0 pt-6">
                  <span aria-hidden="true" className="s-spotlight-gold pointer-events-none absolute left-1/2 top-0 size-80 -translate-x-1/2 -translate-y-1/3" />
                  <span aria-hidden="true" className="pointer-events-none absolute left-[12%] top-6 size-1 rounded-full bg-gold-soft s-bob" />
                  <span aria-hidden="true" className="pointer-events-none absolute right-[14%] top-12 size-1.5 rounded-full bg-volt s-bob [animation-delay:-1.2s]" />
                  <span aria-hidden="true" className="pointer-events-none absolute right-[30%] top-3 size-1 rounded-full bg-gold-soft s-bob [animation-delay:-0.6s]" />
                  <div className="relative flex items-end justify-center gap-2">
                    {podiumSlots.map((player, index) => (
                      <PodiumPlayer key={player.userId} player={player} category={category} place={index === 1 ? 1 : index === 0 ? 2 : 3} current={player.userId === currentUserId} />
                    ))}
                  </div>
                </Surface>
              ) : (
                <Surface className="px-6 py-8 text-center">
                  <Trophy className="mx-auto text-gold" size={32} />
                  <p className="mt-3 text-[17px] font-semibold">Not enough players yet</p>
                  <p className="mt-1 text-[14px] text-ink-2">Play verified matches to be the first on the board.</p>
                </Surface>
              )}

              {listPlayers.length > 0 && (
                <Surface className="s-rise mt-3 divide-y divide-line overflow-hidden" style={{ "--i": 1 } as React.CSSProperties}>
                  {listPlayers.map((player, i) => (
                    <RankRow key={player.userId} player={player} category={category} current={player.userId === currentUserId} index={i} />
                  ))}
                </Surface>
              )}
            </>
          )}
        </div>
      </div>

      <MyRankStrip me={me} category={category} />
      <TabBar />
    </main>
  );
}

const TIER_RING: Record<string, string> = { gold: "border-gold", silver: "border-[#C8CCD2]", bronze: "border-[#A5703F]" };
const tierKey = (frame: string) => (["gold", "silver", "bronze"].includes(frame?.toLowerCase()) ? frame.toLowerCase() : "bronze");
const tierName = (frame: string) => tierKey(frame)[0].toUpperCase() + tierKey(frame).slice(1);
const avatarFor = (player: { username: string; avatarUrl?: string | null }) =>
  player.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(player.username)}`;

const PODIUM = {
  1: { ring: "bg-[conic-gradient(from_180deg,#F8E7B4,#B88A3E,#F8E7B4,#D9B266,#F8E7B4)]", block: "h-28 bg-[linear-gradient(180deg,rgba(238,215,156,0.42),rgba(210,172,94,0.12)_70%,rgba(210,172,94,0.04))] border-gold/40", num: "s-gold-text text-[46px]" },
  2: { ring: "bg-[conic-gradient(from_180deg,#F2F5F7,#8E959C,#F2F5F7,#BFC6CC,#F2F5F7)]", block: "h-[72px] bg-[linear-gradient(180deg,rgba(230,236,240,0.22),rgba(200,206,212,0.05))] border-white/20", num: "text-[34px] text-[#E4E9EE]" },
  3: { ring: "bg-[conic-gradient(from_180deg,#F0C49A,#8A5A2E,#F0C49A,#C58B52,#F0C49A)]", block: "h-14 bg-[linear-gradient(180deg,rgba(214,150,92,0.24),rgba(165,112,63,0.05))] border-[#C58B52]/35", num: "text-[30px] text-[#E9B587]" },
} as const;

function PodiumPlayer({ player, category, place, current }: { player: LeaderboardEntry; category: Category; place: 1 | 2 | 3; current: boolean }) {
  const first = place === 1;
  const look = PODIUM[place];
  const order = place === 1 ? 2 : place === 2 ? 1 : 3;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      {first && <Crown className="s-bob mb-1.5 text-gold drop-shadow-[0_0_10px_rgba(238,215,156,0.7)]" size={26} aria-hidden="true" />}
      <span className={cn("s-pop rounded-full p-[3px]", look.ring)} style={{ "--i": order } as React.CSSProperties}>
        <img
          src={avatarFor(player)}
          alt=""
          width={first ? 78 : 60}
          height={first ? 78 : 60}
          className={cn("rounded-full border-2 border-ground object-cover", first ? "size-[78px]" : "size-[60px]")}
        />
      </span>
      <p className={cn("mt-2 w-full truncate text-center text-[13px] font-bold", current ? "text-volt" : "text-ink")}>@{player.username}</p>
      <p className="mt-0.5 font-display text-[24px] leading-none text-ink">
        <CountUp value={player.stats.value} /> <span className="font-sans text-[10px] font-semibold uppercase tracking-wider text-ink-3">{categoryLabels[category]}</span>
      </p>
      <div
        className={cn("s-grow-y mt-3 grid w-full place-items-start justify-center rounded-t-2xl border border-b-0 pt-2 font-display leading-none", look.block)}
        style={{ "--i": order } as React.CSSProperties}
      >
        <span className={look.num}>{place}</span>
      </div>
    </div>
  );
}

function RankRow({ player, category, current, index }: { player: LeaderboardEntry; category: Category; current: boolean; index: number }) {
  return (
    <div className={cn("s-rise flex min-h-16 items-center gap-3 px-4 py-2.5", current && "bg-volt/[0.08] shadow-[inset_3px_0_0_#D4F829]")} style={{ "--i": Math.min(index, 10) } as React.CSSProperties}>
      <span className={cn("w-7 shrink-0 font-display text-[20px] leading-none tabular-nums", current ? "text-volt" : "text-ink-3")}>{player.rank}</span>
      <img src={avatarFor(player)} alt="" width={40} height={40} loading="lazy" className={cn("size-10 shrink-0 rounded-full border-2 object-cover", TIER_RING[tierKey(player.cardFrame)])} />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-[15px] font-bold", current ? "text-volt" : "text-ink")}>@{player.username}</p>
        <p className="truncate text-[12px] text-ink-3">{player.position || "—"} · {tierName(player.cardFrame)}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-display text-[24px] leading-none tabular-nums">{player.stats.value}</p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-3">{categoryLabels[category]}</p>
      </div>
    </div>
  );
}

function MyRankStrip({ me, category }: { me: MeResponse | null; category: Category }) {
  const movement = me?.rankMovement || 0;
  const ranked = Boolean(me?.myRank && me?.me);
  return (
    <div className="fixed inset-x-0 bottom-[calc(78px+max(10px,env(safe-area-inset-bottom)))] z-40 mx-auto w-full max-w-md px-4 pb-2">
      <div className="flex min-h-16 items-center gap-3 rounded-2xl border border-volt/30 bg-[linear-gradient(180deg,#1E2B22,#111A14)] px-4 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.07)]">
        {ranked && me ? (
          <>
            <span className="s-display s-volt-text text-[28px] tabular-nums">#{me.myRank}</span>
            <img src={avatarFor(me.me)} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold">You</p>
              <p className="text-[12px] text-ink-3">of {me.totalPlayers} players</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-display text-[22px] leading-none tabular-nums">{me.me.stats.value} <span className="font-sans text-[10px] font-medium text-ink-3">{categoryLabels[category]}</span></p>
              {movement !== 0 && (
                <p className={cn("mt-0.5 flex items-center justify-end gap-0.5 text-[11px] font-semibold", movement > 0 ? "text-volt" : "text-live")}>
                  {movement > 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
                  {Math.abs(movement)}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold">You&apos;re not ranked yet</p>
            <p className="text-[12px] leading-snug text-ink-3">Play a verified match to get on the board.</p>
          </div>
        )}
      </div>
    </div>
  );
}
