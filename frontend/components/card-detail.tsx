"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Download, Link2, Loader2, Lock, RotateCw, Share2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PlayerCardArt } from "@/components/player-card-art";
import type { PlayerMockType } from "@/components/player-card";
import type { PlayerData } from "@/components/player-context";
import { calculateStats } from "@/lib/stat-utils";
import { shareCardImage } from "@/lib/card-image";
import { cn } from "@/lib/utils";

type Props = {
  player: PlayerData | PlayerMockType;
  onClose: () => void;
};

type CardFacts = {
  name: string;
  username?: string;
  rating: number;
  position: string;
  playStyle: string;
  avatar?: string;
  bio?: string;
  stats: { label: string; value: number }[];
  played: number;
  wins: number;
  goals: number;
  assists: number;
};

function toFacts(player: PlayerData | PlayerMockType): CardFacts {
  if ("ovr" in player) {
    return {
      name: player.name,
      username: player.username,
      rating: player.ovr,
      position: player.position,
      playStyle: player.style,
      avatar: player.avatarUrl || undefined,
      bio: player.bio,
      stats: Object.entries(player.stats).map(([label, value]) => ({ label, value })),
      played: player.matches,
      wins: 0,
      goals: 0,
      assists: 0,
    };
  }
  return {
    name: player.fullName || player.username || "Player",
    username: player.username || undefined,
    rating: player.rating || 60,
    position: player.position || "CAM",
    playStyle: player.playStyle || "Playmaker",
    avatar: player.avatar || undefined,
    bio: player.bio,
    stats: calculateStats(player),
    played: player.matchesPlayed ?? 0,
    wins: player.wins ?? 0,
    goals: player.goals ?? 0,
    assists: player.assists ?? 0,
  };
}

/** Milestones are earned from real numbers only. Locked ones show how far there is to go. */
function milestones(f: CardFacts) {
  return [
    { label: "First game", have: f.played, need: 1 },
    { label: "First goal", have: f.goals, need: 1 },
    { label: "10 games", have: f.played, need: 10 },
    { label: "10 goals", have: f.goals, need: 10 },
    { label: "10 assists", have: f.assists, need: 10 },
    { label: "10 wins", have: f.wins, need: 10 },
  ];
}

/** Full-screen card view: the place players show their card off and share it. */
export function CardDetail({ player, onClose }: Props) {
  const facts = toFacts(player);
  const [flipped, setFlipped] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareImage = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const result = await shareCardImage(facts);
      if (result === "downloaded") toast.success("Card image saved");
    } catch (err) {
      console.error("Card share failed:", err);
      toast.error("Couldn't make the card image. Try again.");
    } finally {
      setSharing(false);
    }
  };

  const copyLink = async () => {
    if (!facts.username) return;
    const url = `${window.location.origin}/player/${facts.username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Profile link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const winRate = facts.played > 0 ? Math.round((facts.wins / facts.played) * 100) : 0;
  const canShareFiles = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Your card"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ground text-ink"
    >
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(65%_45%_at_50%_40%,rgba(201,164,92,0.2),transparent_70%)]"
        aria-hidden="true"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="s-press grid size-11 place-items-center rounded-full bg-white/[0.06] text-ink"
        >
          <X size={20} />
        </button>
        <span className="text-[15px] font-semibold">Your card</span>
        <span className="size-11" aria-hidden="true" />
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center px-6 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label={flipped ? "Show the front of your card" : "Show your career stats"}
          className="relative mt-4 w-[min(76vw,300px)]"
          style={{ perspective: "1400px" }}
        >
          <motion.div
            className="relative w-full"
            style={{ aspectRatio: "1417 / 1878", transformStyle: "preserve-3d", WebkitTransformStyle: "preserve-3d" }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
              <PlayerCardArt
                name={facts.name}
                rating={facts.rating}
                position={facts.position}
                playStyle={facts.playStyle}
                avatar={facts.avatar}
                stats={facts.stats}
              />
            </div>
            <div
              className="absolute inset-0"
              style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <CardBack facts={facts} winRate={winRate} />
            </div>
          </motion.div>
        </button>

        <p className="mt-4 flex items-center gap-1.5 text-[13px] text-ink-3">
          <RotateCw size={14} aria-hidden="true" /> Tap the card to {flipped ? "see the front" : "see your career"}
        </p>

        <div className="mt-auto w-full space-y-2 pt-6">
          <Button size="lg" className="w-full" onClick={shareImage} disabled={sharing}>
            {sharing ? <Loader2 className="animate-spin" /> : canShareFiles ? <Share2 /> : <Download />}
            {sharing ? "Making your image" : canShareFiles ? "Share my card" : "Save card image"}
          </Button>
          {facts.username ? (
            <Button size="lg" variant="outline" className="w-full" onClick={copyLink}>
              {copied ? <Check /> : <Link2 />} {copied ? "Link copied" : "Copy profile link"}
            </Button>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

function CardBack({ facts, winRate }: { facts: CardFacts; winRate: number }) {
  const list = milestones(facts);
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[9%/7%] border border-gold/40 bg-[linear-gradient(160deg,#1D1A14_0%,#0F0E0C_60%)] p-[7%] text-left">
      <p className="text-[11px] font-semibold text-gold-soft">Career</p>
      <p className="mt-0.5 truncate font-display text-[30px] leading-none tracking-wide">{facts.name}</p>
      {facts.username ? <p className="mt-1 truncate text-[12px] text-ink-3">@{facts.username}</p> : null}
      {facts.bio ? <p className="mt-2 line-clamp-2 text-[12px] italic leading-snug text-ink-2">&ldquo;{facts.bio}&rdquo;</p> : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          { v: facts.played, l: "Games" },
          { v: `${winRate}%`, l: "Win rate" },
          { v: facts.goals, l: "Goals" },
          { v: facts.assists, l: "Assists" },
        ].map((s) => (
          <div key={s.l} className="rounded-xl bg-white/[0.05] px-3 py-2">
            <div className="font-display text-[24px] leading-none tabular-nums">{s.v}</div>
            <div className="mt-0.5 text-[10px] text-ink-3">{s.l}</div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] font-semibold text-ink-2">Milestones</p>
      <ul className="mt-1.5 grid grid-cols-2 gap-1.5">
        {list.map((m) => {
          const earned = m.have >= m.need;
          return (
            <li
              key={m.label}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px]",
                earned ? "bg-gold/15 text-gold-soft" : "bg-white/[0.03] text-ink-3",
              )}
            >
              {earned ? <Check size={12} className="shrink-0" /> : <Lock size={11} className="shrink-0" />}
              <span className="truncate">{m.label}</span>
              {!earned && m.need > 1 ? <span className="ml-auto tabular-nums">{Math.min(m.have, m.need)}/{m.need}</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
