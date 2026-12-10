import type { CSSProperties } from "react";

/** Shared shape and formatting for a player's match history. */
export interface MatchStat {
  goals: number;
  assists: number;
  saves: number;
  tackles: number;
  cleanSheet: boolean;
  motm: boolean;
  yellowCards: number;
  redCards: number;
  ownGoals: number;
  noShow: boolean;
}

export interface MatchHistoryEntry {
  matchId: string;
  title: string;
  format: string;
  matchDate: string;
  outcome: "Win" | "Loss" | "Draw" | "Unknown";
  team: "A" | "B";
  teamAScore: number | null;
  teamBScore: number | null;
  xpGained: number;
  stats: MatchStat;
  isStarred?: boolean;
}

export const OUTCOME = {
  Win: { letter: "W", cls: "bg-volt text-volt-ink" },
  Loss: { letter: "L", cls: "bg-live/15 text-live" },
  Draw: { letter: "D", cls: "bg-white/[0.08] text-ink-2" },
  Unknown: { letter: "–", cls: "bg-white/[0.06] text-ink-3" },
} as const;

export const stagger = (i: number) => ({ "--i": Math.min(i, 8) }) as CSSProperties;

export function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(d);
}

/** Score from the player's side: own team first. */
export function scoreLine(m: MatchHistoryEntry) {
  if (m.teamAScore === null || m.teamBScore === null) return null;
  return m.team === "A" ? `${m.teamAScore}–${m.teamBScore}` : `${m.teamBScore}–${m.teamAScore}`;
}

export function statTags(s: MatchStat) {
  const tags: string[] = [];
  if (s.goals) tags.push(`${s.goals} ${s.goals === 1 ? "goal" : "goals"}`);
  if (s.assists) tags.push(`${s.assists} ${s.assists === 1 ? "assist" : "assists"}`);
  if (s.tackles) tags.push(`${s.tackles} ${s.tackles === 1 ? "tackle" : "tackles"}`);
  if (s.saves) tags.push(`${s.saves} ${s.saves === 1 ? "save" : "saves"}`);
  if (s.cleanSheet) tags.push("Clean sheet");
  return tags;
}
