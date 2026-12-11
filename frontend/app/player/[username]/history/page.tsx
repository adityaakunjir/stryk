import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { History as HistoryIcon } from "lucide-react";

import { HistoryRow } from "@/components/history-row";
import { PushedHeader } from "@/components/pushed-header";
import { EmptyState, Screen, Stat, Surface } from "@/components/ui/surface";
import { stagger, type MatchHistoryEntry } from "@/lib/match-history";

const BASE_URL_RAW = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const API_BASE_URL = (!BASE_URL_RAW.endsWith("/api/v1") && !BASE_URL_RAW.endsWith("/api/v1/")) 
  ? BASE_URL_RAW.replace(/\/$/, "") + "/api/v1"
  : BASE_URL_RAW;

type Props = {
  params: Promise<{ username: string }>;
};

async function getPlayerHistory(username: string) {
  let url = `${API_BASE_URL}/players/username/${encodeURIComponent(username)}/history`;
  if (API_BASE_URL.includes("localhost")) {
    url = url.replace("localhost", "127.0.0.1");
  }
  
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data || [];
  } catch (e) {
    console.error("Error fetching match history:", e);
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const username = decodeURIComponent(resolvedParams.username).toLowerCase();
  return {
    title: `${username}'s Match History | STRYK`,
    description: `View ${username}'s historical match results and performances.`
  };
}

export default async function MatchHistoryPage({ params }: Props) {
  const resolvedParams = await params;
  const username = decodeURIComponent(resolvedParams.username).toLowerCase();

  const history: MatchHistoryEntry[] | null = await getPlayerHistory(username);

  if (!history) {
    notFound();
  }

  const wins = history.filter((m) => m.outcome === "Win").length;
  const goals = history.reduce((n, m) => n + (m.stats?.goals || 0), 0);
  const assists = history.reduce((n, m) => n + (m.stats?.assists || 0), 0);

  return (
    <Screen>
      <PushedHeader title="Match history" subtitle={`@${username}`} fallback={`/player/${username}`} />

      <div className="space-y-3 px-4 pt-1">
        {history.length === 0 ? (
          <EmptyState
            icon={<HistoryIcon size={24} />}
            title="No games yet"
            body={`@${username} hasn't played a confirmed game yet.`}
            action={
              <Link href={`/player/${username}`} className="s-press flex h-11 w-full items-center justify-center rounded-full border border-line-strong text-[15px] font-semibold">
                Back to their card
              </Link>
            }
          />
        ) : (
          <>
            <Surface className="s-rise grid grid-cols-4 gap-2 p-4">
              <Stat value={history.length} label="Played" />
              <Stat value={wins} label="Wins" />
              <Stat value={goals} label="Goals" />
              <Stat value={assists} label="Assists" />
            </Surface>
            <ul className="space-y-3">
              {history.map((m, i) => (
                <li key={m.matchId} className="s-rise" style={stagger(i + 1)}>
                  <HistoryRow match={m} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Screen>
  );
}
