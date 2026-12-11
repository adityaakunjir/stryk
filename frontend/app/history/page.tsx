"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { History as HistoryIcon, Star, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BackHeader, Chip, EmptyState, Screen, Stat, Surface } from "@/components/ui/surface";
import { useBack } from "@/lib/use-back";
import { cn } from "@/lib/utils";
import { HistoryRow } from "@/components/history-row";
import { OUTCOME, stagger, type MatchHistoryEntry } from "@/lib/match-history";

type Filter = "all" | "wins" | "starred";


export default function HistoryPage() {
  const back = useBack("/settings");
  const [history, setHistory] = useState<MatchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const profRes = await fetch("/api/profile");
        const profData = await profRes.json();
        if (!profData.success || !profData.profile) return;
        const histRes = await fetch(`/api/players/username/${profData.profile.username}/history`);
        const histData = await histRes.json();
        if (histData.success) setHistory(histData.data);
      } catch (err) {
        console.error("Failed to fetch history:", err);
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const flipStar = (matchId: string) =>
    setHistory((prev) => prev.map((m) => (m.matchId === matchId ? { ...m, isStarred: !m.isStarred } : m)));

  const handleToggleStar = async (matchId: string) => {
    flipStar(matchId);
    try {
      const res = await fetch(`/api/profile/me/history/${matchId}/star`, { method: "POST" });
      if (!res.ok) flipStar(matchId);
    } catch (err) {
      console.error("Failed to toggle star:", err);
      flipStar(matchId);
    }
  };

  const summary = useMemo(() => {
    const played = history.length;
    const wins = history.filter((m) => m.outcome === "Win").length;
    const goals = history.reduce((n, m) => n + (m.stats?.goals || 0), 0);
    const assists = history.reduce((n, m) => n + (m.stats?.assists || 0), 0);
    const form = history.slice(0, 5).map((m) => m.outcome);
    return { played, wins, goals, assists, form };
  }, [history]);

  const shown = history.filter((m) => (filter === "wins" ? m.outcome === "Win" : filter === "starred" ? m.isStarred : true));

  return (
    <Screen>
      <BackHeader title="Match history" subtitle={history.length ? `${history.length} ${history.length === 1 ? "game" : "games"} played` : undefined} onBack={back} />

      <div className="space-y-5 px-4 pt-1">
        {loading ? (
          <div className="grid place-items-center py-24 text-ink-3">
            <Loader2 className="animate-spin" size={28} aria-label="Loading" />
          </div>
        ) : history.length === 0 ? (
          <EmptyState
            icon={<HistoryIcon size={24} />}
            title={failed ? "Couldn't load your games" : "No games yet"}
            body={failed ? "Check your connection and try again." : "Play your first game and your results and stats will show up here."}
            action={
              failed ? (
                <Button className="w-full" onClick={() => window.location.reload()}>Try again</Button>
              ) : (
                <Button asChild className="w-full"><Link href="/matches">Find a game</Link></Button>
              )
            }
          />
        ) : (
          <>
            <Surface className="s-rise p-4">
              <div className="grid grid-cols-4 gap-2">
                <Stat value={summary.played} label="Played" />
                <Stat value={summary.wins} label="Wins" />
                <Stat value={summary.goals} label="Goals" />
                <Stat value={summary.assists} label="Assists" />
              </div>
              {summary.form.length > 0 && (
                <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                  <span className="text-[13px] text-ink-3">Last {summary.form.length}</span>
                  <div className="flex gap-1.5" aria-label={`Form: ${summary.form.join(", ")}`}>
                    {summary.form.map((o, i) => (
                      <span key={i} className={cn("grid size-6 place-items-center rounded-md text-[12px] font-bold", OUTCOME[o].cls)}>{OUTCOME[o].letter}</span>
                    ))}
                  </div>
                </div>
              )}
            </Surface>

            <div className="s-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filter games">
              <Chip selected={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
              <Chip selected={filter === "wins"} onClick={() => setFilter("wins")}>Wins</Chip>
              <Chip selected={filter === "starred"} onClick={() => setFilter("starred")}>Starred</Chip>
            </div>

            {shown.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-ink-3">
                {filter === "starred" ? "Star a game to keep it here." : "No wins yet. Your next one will show up here."}
              </p>
            ) : (
              <ul className="space-y-3">
                {shown.map((m, i) => (
                  <li key={m.matchId} className="s-rise" style={stagger(i)}>
                    <HistoryRow
                      match={m}
                      trailing={
                        <button
                          type="button"
                          onClick={() => handleToggleStar(m.matchId)}
                          aria-pressed={!!m.isStarred}
                          aria-label={m.isStarred ? "Unstar this game" : "Star this game"}
                          className={cn("s-press -mr-2 -mt-1.5 grid size-11 place-items-center rounded-full", m.isStarred ? "text-gold" : "text-ink-3 hover:text-ink-2")}
                        >
                          <Star size={18} fill={m.isStarred ? "currentColor" : "none"} />
                        </button>
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Screen>
  );
}
