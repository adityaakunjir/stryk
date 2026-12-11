"use client";

import { useState, useEffect } from "react";
import { Plus, Minus, Loader2 } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Surface } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";
import { useStrykAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import { usePlayer } from "@/components/player-context";
import { cn } from "@/lib/utils";

interface ProgressionStatus {
  currentPoints: number;
  totalPointsEarned: number;
  verifiedMatchCount: number;
  statCap: number;
  stats: Record<string, { current: number; toCap: number }>;
  nextMatchRewardPreview: string;
}

interface ProgressionSpendProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProgressionSpend({ isOpen, onClose }: ProgressionSpendProps) {
  const router = useRouter();
  const { getToken } = useStrykAuth();
  const { playerData } = usePlayer();
  
  const [status, setStatus] = useState<ProgressionStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [spendState, setSpendState] = useState<Record<string, number>>({
    pace: 0, shooting: 0, passing: 0, dribbling: 0, defending: 0, physical: 0,
    gkDiving: 0, gkHandling: 0, gkKicking: 0, gkReflexes: 0, gkPositioning: 0
  });
  
  const [predictedOvr, setPredictedOvr] = useState<number | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isGK = playerData?.position === "GK";
  
  const displayStats = isGK 
    ? ["gkDiving", "gkHandling", "gkKicking", "gkReflexes", "gkPositioning", "pace", "physical"] 
    : ["pace", "shooting", "passing", "dribbling", "defending", "physical"];

  const formatLabel = (s: string) => {
    if (s.startsWith("gk")) return s.replace("gk", "GK ");
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  async function loadStatus() {
    setIsLoading(true);
    try {
      const token = await getToken();
      const res = await fetch("/api/player/progression-status", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadStatus();
      setSpendState({
        pace: 0, shooting: 0, passing: 0, dribbling: 0, defending: 0, physical: 0,
        gkDiving: 0, gkHandling: 0, gkKicking: 0, gkReflexes: 0, gkPositioning: 0
      });
      setPredictedOvr(playerData?.rating || null);
    }
  }, [isOpen]);

  const pointsSpent = Object.values(spendState).reduce((a, b) => a + b, 0);
  const availablePoints = status ? status.currentPoints - pointsSpent : 0;

  useEffect(() => {
    if (!isOpen || !status || pointsSpent === 0) return;
    
    const handler = setTimeout(async () => {
      setIsPredicting(true);
      try {
        const token = await getToken();
        const currentTotals = { ...spendState };
        for (const key of Object.keys(currentTotals)) {
           currentTotals[key] += status.stats[key]?.current || 0;
        }
        
        const res = await fetch("/api/ml/predict-ovr", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            position: playerData?.position || "CAM",
            ...currentTotals
          })
        });
        if (res.ok) {
          const data = await res.json();
          setPredictedOvr(data.predicted_ovr);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsPredicting(false);
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [spendState, isOpen, pointsSpent]);

  const handleIncrement = (stat: string) => {
    if (availablePoints <= 0) return;
    if (!status) return;
    
    const maxAllowed = status.stats[stat]?.toCap || 0;
    if (spendState[stat] >= maxAllowed) return;
    
    setSpendState(prev => ({ ...prev, [stat]: prev[stat] + 1 }));
  };

  const handleDecrement = (stat: string) => {
    if (spendState[stat] <= 0) return;
    setSpendState(prev => ({ ...prev, [stat]: prev[stat] - 1 }));
  };

  const handleSubmit = async () => {
    if (pointsSpent <= 0) return;
    setIsSubmitting(true);
    setError("");
    
    try {
      const token = await getToken();
      const res = await fetch("/api/player/spend-points", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(spendState)
      });
      
      if (res.ok) {
        onClose();
        router.refresh();
        window.location.reload();
      } else {
        const data = await res.json();
        setError(data.detail || "Couldn't upgrade your stats. Try again.");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={isOpen} onClose={onClose} title="Upgrade your stats">
      {isLoading ? (
        <div className="grid place-items-center py-20 text-ink-3" role="status">
          <Loader2 className="animate-spin" size={26} aria-label="Loading" />
        </div>
      ) : status ? (
        <div className="space-y-5 pt-1">
          <Surface tone="raised" className="grid grid-cols-2 divide-x divide-line p-5">
            <div className="pr-4">
              <div className="font-display text-[44px] leading-none tabular-nums text-ink">{availablePoints}</div>
              <div className="mt-1 text-[13px] text-ink-3">Points to spend</div>
            </div>
            <div className="pl-4">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[44px] leading-none tabular-nums text-gold-soft">{predictedOvr ?? playerData?.rating ?? 60}</span>
                {isPredicting ? <Loader2 size={14} className="animate-spin text-ink-3" aria-label="Updating" /> : null}
              </div>
              <div className="mt-1 text-[13px] text-ink-3">
                {pointsSpent > 0 ? <>New OVR, from {playerData?.rating || 60}</> : "Your OVR"}
              </div>
            </div>
          </Surface>

          {status.currentPoints === 0 && pointsSpent === 0 && (
            <p className="rounded-2xl bg-white/[0.04] p-4 text-[14px] text-ink-2">
              You don&apos;t have any points yet. Play confirmed games to level up and earn them.
            </p>
          )}

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[15px] font-semibold">Your stats</h3>
              <span className="text-[13px] text-ink-3">Max {status.statCap}</span>
            </div>
            <ul className="divide-y divide-line rounded-3xl border border-line bg-surface">
              {displayStats.map((stat) => {
                const statData = status.stats[stat];
                if (!statData) return null;
                const spent = spendState[stat];
                const total = statData.current + spent;
                const atCap = total >= status.statCap;
                const label = formatLabel(stat);
                return (
                  <li key={stat} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium">{label}</div>
                      <div className="mt-0.5 text-[13px] tabular-nums text-ink-3">
                        {statData.current}
                        {spent > 0 ? <> → <span className="text-ink">{total}</span></> : null}
                        {atCap ? " · maxed" : null}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDecrement(stat)}
                      disabled={spent === 0}
                      aria-label={`Remove a point from ${label}`}
                      className="s-press grid size-11 place-items-center rounded-full bg-white/[0.06] text-ink disabled:opacity-30"
                    >
                      <Minus size={18} />
                    </button>
                    <span className={cn("w-9 text-center font-display text-[22px] tabular-nums", spent > 0 ? "text-ink" : "text-ink-3")}>
                      {spent > 0 ? `+${spent}` : "0"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleIncrement(stat)}
                      disabled={availablePoints <= 0 || atCap}
                      aria-label={`Add a point to ${label}`}
                      className="s-press grid size-11 place-items-center rounded-full bg-volt text-volt-ink disabled:bg-white/[0.06] disabled:text-ink-3"
                    >
                      <Plus size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {pointsSpent > 0 && (
            <div className="sticky bottom-0 -mx-4 bg-surface px-4 pb-1 pt-3">
              {error && <p role="alert" className="mb-3 text-center text-[14px] text-live">{error}</p>}
              <Button size="lg" onClick={handleSubmit} disabled={isSubmitting} className="w-full">
                {isSubmitting ? <><Loader2 className="animate-spin" /> Saving</> : `Use ${pointsSpent} ${pointsSpent === 1 ? "point" : "points"}`}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-[15px] font-semibold">Couldn&apos;t load your stats</p>
          <p className="mt-1 text-[14px] text-ink-3">Check your connection and try again.</p>
          <Button variant="outline" className="mt-5" onClick={loadStatus}>Try again</Button>
        </div>
      )}
    </Sheet>
  );
}
