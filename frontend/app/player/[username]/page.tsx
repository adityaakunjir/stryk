import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight, PenLine } from "lucide-react";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { FriendActionButton } from "@/components/friend-action-button";
import { UpgradeOverlay } from "@/components/upgrade-overlay";
import { PushedHeader } from "@/components/pushed-header";
import { PlayerCardArt } from "@/components/player-card-art";
import { Screen, Stat, Surface, Tag } from "@/components/ui/surface";
import { calculateStats } from "@/lib/stat-utils";

export const dynamic = "force-dynamic";

const BASE_URL_RAW = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
const API_BASE_URL = (!BASE_URL_RAW.endsWith("/api/v1") && !BASE_URL_RAW.endsWith("/api/v1/")) 
  ? BASE_URL_RAW.replace(/\/$/, "") + "/api/v1"
  : BASE_URL_RAW;

type Props = {
  params: Promise<{ username: string }>;
};

async function getUserByUsername(username: string) {
  const urls = [
    `${API_BASE_URL}/players/username/${encodeURIComponent(username)}`,
  ];
  
  // If API_BASE_URL has localhost, also try 127.0.0.1 as a fallback due to Windows IPv6 resolution issues in Node.js
  if (API_BASE_URL.includes("localhost")) {
    const ipv4Base = API_BASE_URL.replace("localhost", "127.0.0.1");
    urls.push(`${ipv4Base}/players/username/${encodeURIComponent(username)}`);
  }
  
  // Try search fallback if direct username endpoint fails/isn't found
  urls.push(`${API_BASE_URL}/search?q=${encodeURIComponent(username)}`);
  if (API_BASE_URL.includes("localhost")) {
    const ipv4Base = API_BASE_URL.replace("localhost", "127.0.0.1");
    urls.push(`${ipv4Base}/search?q=${encodeURIComponent(username)}`);
  }

  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        console.warn(`[STRYK Profile] Fetch to ${url} failed with status: ${res.status}`);
        continue;
      }
      const data = await res.json();
      
      // If the URL was a search endpoint, it returns an array
      if (Array.isArray(data)) {
        const matched = data.find((u: any) => u.username.toLowerCase() === username.toLowerCase());
        if (matched) {
          return matched;
        }
      } else if (data && data.username) {
        // Direct player object
        return data;
      }
    } catch (e) {
      console.error(`[STRYK Profile] Error fetching from ${url}:`, e);
    }
  }
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const username = decodeURIComponent(resolvedParams.username).toLowerCase();

  const user = await getUserByUsername(username);

  if (!user) {
    return { title: "Player Not Found | STRYK" };
  }

  return {
    title: `${user.fullName || user.username}'s STRYK Card`,
    description: `Check out ${user.fullName || user.username}'s football identity on STRYK!`};
}

export default async function PublicPlayerPage({ params }: Props) {
  const { userId: clerkId, getToken } = await auth();

  const resolvedParams = await params;
  const username = decodeURIComponent(resolvedParams.username).toLowerCase();

  const user = await getUserByUsername(username);

  if (!user) {
    notFound();
  }

  const player = {
    fullName: user.fullName || user.username,
    username: user.username as string,
    avatar: (user.avatarUrl as string) || "",
    position: (user.position as string) || "CAM",
    playStyle: (user.playStyle as string) || "Playmaker",
    bio: (user.bio as string) || "",
    matchesPlayed: user.matchesPlayed ?? 0,
    wins: user.wins ?? 0,
    draws: user.draws ?? 0,
    losses: user.losses ?? 0,
    goals: user.goals ?? 0,
    assists: user.assists ?? 0,
    tackles: user.tackles ?? 0,
    saves: user.saves ?? 0,
    intercepts: user.intercepts ?? 0,
    rating: user.OVR ?? user.overall ?? 60,
  };
  const stats = calculateStats({ ...user, ...player });

  const { wins, draws, losses } = player;
  const totalMatches = wins + draws + losses;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;
  const pct = (n: number) => (totalMatches > 0 ? (n / totalMatches) * 100 : 0);

  const isSelf = Boolean(clerkId && user.clerkId && clerkId === user.clerkId);

  let friendStatus: "none" | "pending_sent" | "pending_received" | "accepted" = "none";
  let friendRequestId: string | undefined = undefined;

  if (clerkId && !isSelf) {
    try {
      const token = await getToken();
      const statusRes = await fetch(`${API_BASE_URL}/friends/status/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        friendStatus = statusData.status || "none";
        friendRequestId = statusData.requestId;
      }
    } catch (e) {
      console.error("[STRYK Profile] Failed to fetch friend status", e);
    }
  }

  return (
    <Screen>
      <PushedHeader title={isSelf ? "Your card" : player.fullName} subtitle={`@${player.username}`} fallback="/search" />

      <div className="px-4">
        <div className="s-reveal mx-auto mt-2 w-[240px]">
          <PlayerCardArt
            name={player.fullName}
            rating={player.rating}
            position={player.position}
            playStyle={player.playStyle}
            avatar={player.avatar || undefined}
            stats={stats}
          />
        </div>

        <div className="s-rise mt-5 flex flex-wrap items-center justify-center gap-2" style={{ "--i": 1 } as React.CSSProperties}>
          <Tag tone="gold">{player.rating} OVR</Tag>
          <Tag>{player.position}</Tag>
          <Tag>{player.playStyle}</Tag>
        </div>
        {player.bio ? (
          <p className="s-rise mx-auto mt-3 max-w-[300px] text-center text-[15px] leading-relaxed text-ink-2" style={{ "--i": 2 } as React.CSSProperties}>
            {player.bio}
          </p>
        ) : null}

        <div className="mt-6">
          {isSelf ? (
            <Link
              href="/identity"
              className="s-press flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line-strong text-[15px] font-semibold text-ink hover:bg-white/[0.06]"
            >
              <PenLine size={18} /> Edit my card
            </Link>
          ) : clerkId ? (
            <FriendActionButton targetUserId={user.id} initialStatus={friendStatus} requestId={friendRequestId} />
          ) : (
            <Link
              href="/"
              className="s-press flex h-12 w-full items-center justify-center rounded-full bg-volt text-[15px] font-semibold text-volt-ink"
            >
              Make your own card
            </Link>
          )}
        </div>

        <Surface className="s-rise mt-4 grid grid-cols-4 gap-2 p-5 text-center" style={{ "--i": 3 } as React.CSSProperties}>
          <Stat value={player.matchesPlayed || totalMatches} label="Played" />
          <Stat value={wins} label="Wins" />
          <Stat value={player.goals} label="Goals" />
          <Stat value={player.assists} label="Assists" />
        </Surface>

        <Link href={`/player/${username}/history`} className="s-press s-rise mt-3 block" style={{ "--i": 4 } as React.CSSProperties}>
          <Surface className="p-5 hover:bg-raised">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold">Match history</span>
              <span className="flex items-center gap-1 text-[13px] text-ink-3">
                {totalMatches} {totalMatches === 1 ? "game" : "games"} <ChevronRight size={16} />
              </span>
            </div>
            <div className="mt-4 flex items-end gap-4">
              <div className="flex-1">
                <div className="mb-2 flex justify-between text-[12px] font-medium tabular-nums">
                  <span className="text-ink">{wins} won</span>
                  <span className="text-ink-3">{draws} drawn</span>
                  <span className="text-ink-3">{losses} lost</span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div style={{ width: `${pct(wins)}%` }} className="h-full bg-ink" />
                  <div style={{ width: `${pct(draws)}%` }} className="h-full bg-ink-3" />
                  <div style={{ width: `${pct(losses)}%` }} className="h-full bg-live/70" />
                </div>
              </div>
              <Stat value={`${winRate}%`} label="Win rate" className="text-right" />
            </div>
          </Surface>
        </Link>
      </div>

      {isSelf && user.needsUpgradeAnimation ? <UpgradeOverlay level={user.level || 1} needsUpgrade={true} /> : null}
    </Screen>
  );
}
