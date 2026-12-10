"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";

export type WeekGame = {
  id: string;
  title: string;
  location: string;
  date: string;
  format: string;
  status?: string;
  spotsLeft: number;
  joined?: boolean;
};
export type WeekAction = { kind: string; matchId: string; title: string; label: string };
export type FootballWeek = {
  upcoming: WeekGame[];
  available: WeekGame[];
  actions: WeekAction[];
  pendingInvites: number;
  xp?: number;
  level?: number;
  matchesPlayed?: number;
};

/** One request for the whole Home screen: games, to-dos, invites, XP and level. */
export function useFootballWeek() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [data, setData] = useState<FootballWeek | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const token = await getToken();
      if (!token) throw new Error("Sign in required");
      const response = await fetch("/api/dashboard/week", { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error("Unable to load games");
      setData(await response.json());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load]);

  return { data, error, loading, reload: load };
}

const DAY = 86_400_000;

/** "Today", "Tomorrow" or "Sat 14 Dec", plus the kickoff time. */
export function kickoffLabel(iso: string, now = new Date()) {
  const date = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(date) - startOf(now)) / DAY);
  const day = days === 0 ? "Today" : days === 1 ? "Tomorrow" : date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return { day, time, days, weekday: date.toLocaleDateString(undefined, { weekday: "short" }), dayOfMonth: date.getDate() };
}

/** "in 3h", "in 2 days", "Live" style countdown for the next game. */
export function countdown(iso: string, now = Date.now()) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "Kicking off";
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return `in ${Math.max(1, Math.round(ms / 60_000))} min`;
  if (hours < 24) return `in ${hours}h`;
  const days = Math.round(ms / DAY);
  return `in ${days} day${days === 1 ? "" : "s"}`;
}
