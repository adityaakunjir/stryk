"use client";

import { useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Chip } from "@/components/ui/surface";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { apiErrorText } from "@/lib/api-error";

interface StatSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchId: string;
  matchFormat: string;
  isGoalkeeper: boolean;
  onSuccess: () => void;
}

export function StatSubmissionModal({ isOpen, onClose, matchId, matchFormat, isGoalkeeper, onSuccess }: StatSubmissionModalProps) {
  const [activeTab, setActiveTab] = useState<"Core" | "Attack" | "Defense" | "GK" | "Discipline">("Core");

  // Core
  const [goals, setGoals] = useState(0);
  const [assists, setAssists] = useState(0);
  const [noShow, setNoShow] = useState(false);
  
  // Attack & Midfield
  const [shotsOnTarget, setShotsOnTarget] = useState(0);
  const [keyPasses, setKeyPasses] = useState(0);
  const [progressivePasses, setProgressivePasses] = useState(0);
  
  // Defense & Physical
  const [tackles, setTackles] = useState(0);
  const [interceptions, setInterceptions] = useState(0);
  const [blocks, setBlocks] = useState(0);
  const [clearances, setClearances] = useState(0);
  const [ballRecoveries, setBallRecoveries] = useState(0);
  const [duelsWon, setDuelsWon] = useState(0);
  const [aerialDuelsWon, setAerialDuelsWon] = useState(0);
  const [cleanSheet, setCleanSheet] = useState(false); // also used by GK
  
  // GK
  const [saves, setSaves] = useState(0);
  const [bigSaves, setBigSaves] = useState(0);
  const [penaltySaves, setPenaltySaves] = useState(0);
  const [distributionAssists, setDistributionAssists] = useState(0);
  
  // Discipline
  const [yellowCards, setYellowCards] = useState(0);
  const [redCards, setRedCards] = useState(0);
  const [ownGoals, setOwnGoals] = useState(0);

  const [loading, setLoading] = useState(false);

  // Format caps
  const formatGoalsCaps: Record<string, number> = {
    "3v3": 4,
    "5v5": 5,
    "7v7": 5,
    "11v11": 6,
  };
  const goalCap = formatGoalsCaps[matchFormat] || 6;

  const handleIncrement = (setter: React.Dispatch<React.SetStateAction<number>>, value: number, max: number = 99) => {
    if (value < max) setter(value + 1);
  };

  const handleDecrement = (setter: React.Dispatch<React.SetStateAction<number>>, value: number) => {
    if (value > 0) setter(value - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/matches/${matchId}/submit-stats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goals,
          assists,
          shotsOnTarget,
          keyPasses,
          progressivePasses,
          tackles,
          interceptions,
          blocks,
          clearances,
          ballRecoveries,
          duelsWon,
          aerialDuelsWon,
          saves,
          bigSaves,
          penaltySaves,
          distributionAssists,
          cleanSheet,
          yellowCards,
          redCards,
          ownGoals,
          noShow
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success("Stats sent. Your teammates will confirm them.");
        onSuccess();
        onClose();
      } else {
        toast.error(apiErrorText(data, "Couldn't send your stats. Try again."));
      }
    } catch (err) {
      console.error(err);
      toast.error("Couldn't reach STRYK. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const tabs = (["Core", "Attack", "Defense", "GK", "Discipline"] as const).filter((t) => t !== "GK" || isGoalkeeper);
  const tabLabel: Record<string, string> = { Core: "Main", Attack: "Attack", Defense: "Defence", GK: "Keeper", Discipline: "Cards" };

  const stepper = (label: string, value: number, setter: React.Dispatch<React.SetStateAction<number>>, max: number = 99, tone?: "warn" | "live") => (
    <li className="flex items-center gap-3 px-4 py-2.5">
      <span className={cn("min-w-0 flex-1 text-[15px] font-medium", tone === "warn" && "text-[#F5C451]", tone === "live" && "text-live")}>{label}</span>
      <button
        type="button"
        onClick={() => handleDecrement(setter, value)}
        disabled={value === 0}
        aria-label={`One less ${label.toLowerCase()}`}
        className="s-press grid size-11 place-items-center rounded-full bg-white/[0.06] text-ink disabled:opacity-30"
      >
        <Minus size={18} />
      </button>
      <span className="w-8 text-center font-display text-[24px] tabular-nums" aria-live="polite">{value}</span>
      <button
        type="button"
        onClick={() => handleIncrement(setter, value, max)}
        disabled={value >= max}
        aria-label={`One more ${label.toLowerCase()}`}
        className="s-press grid size-11 place-items-center rounded-full bg-volt text-volt-ink disabled:bg-white/[0.06] disabled:text-ink-3"
      >
        <Plus size={18} />
      </button>
    </li>
  );

  const toggle = (label: string, on: boolean, set: (v: boolean) => void, hint?: string, danger?: boolean) => (
    <li>
      <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left">
        <span className="min-w-0 flex-1">
          <span className={cn("block text-[15px] font-medium", on && danger && "text-live")}>{label}</span>
          {hint ? <span className="block text-[13px] text-ink-3">{hint}</span> : null}
        </span>
        <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? (danger ? "bg-live" : "bg-volt") : "bg-white/[0.12]")}>
          <span className={cn("absolute top-1 size-5 rounded-full transition-all", on ? "left-6 bg-ground" : "left-1 bg-ink-2")} />
        </span>
      </button>
    </li>
  );

  const list = "divide-y divide-line rounded-3xl border border-line bg-surface";

  return (
    <Sheet open={isOpen} onClose={onClose} title="Your stats from this game">
      <p className="-mt-1 mb-4 text-[14px] text-ink-3">Teammates confirm these before they count on your card.</p>

      <div className="s-no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Stat groups">
        {tabs.map((tab) => (
          <Chip key={tab} role="tab" aria-selected={activeTab === tab} selected={activeTab === tab} onClick={() => setActiveTab(tab)}>
            {tabLabel[tab]}
          </Chip>
        ))}
      </div>

      <div className="space-y-3">
        {activeTab === "Core" && (
          <>
            <ul className={list}>
              {stepper("Goals", goals, setGoals, goalCap)}
              {stepper("Assists", assists, setAssists)}
            </ul>
            <ul className={list}>{toggle("I didn't play", noShow, setNoShow, "Turn on if you missed this game", true)}</ul>
          </>
        )}

        {activeTab === "Attack" && (
          <ul className={list}>
            {stepper("Shots on target", shotsOnTarget, setShotsOnTarget)}
            {stepper("Key passes", keyPasses, setKeyPasses)}
            {stepper("Forward passes", progressivePasses, setProgressivePasses)}
          </ul>
        )}

        {activeTab === "Defense" && (
          <>
            <ul className={list}>
              {stepper("Tackles", tackles, setTackles)}
              {stepper("Interceptions", interceptions, setInterceptions)}
              {stepper("Blocks", blocks, setBlocks)}
              {stepper("Clearances", clearances, setClearances)}
              {stepper("Ball recoveries", ballRecoveries, setBallRecoveries)}
              {stepper("Duels won", duelsWon, setDuelsWon)}
              {stepper("Headers won", aerialDuelsWon, setAerialDuelsWon)}
            </ul>
            {!isGoalkeeper && <ul className={list}>{toggle("Clean sheet", cleanSheet, setCleanSheet, "Your team didn't concede")}</ul>}
          </>
        )}

        {activeTab === "GK" && isGoalkeeper && (
          <>
            <ul className={list}>
              {stepper("Saves", saves, setSaves)}
              {stepper("Big saves", bigSaves, setBigSaves)}
              {stepper("Penalty saves", penaltySaves, setPenaltySaves)}
              {stepper("Assists from your passes", distributionAssists, setDistributionAssists)}
            </ul>
            <ul className={list}>{toggle("Clean sheet", cleanSheet, setCleanSheet, "Your team didn't concede")}</ul>
          </>
        )}

        {activeTab === "Discipline" && (
          <ul className={list}>
            {stepper("Yellow cards", yellowCards, setYellowCards, 2, "warn")}
            {stepper("Red cards", redCards, setRedCards, 1, "live")}
            {stepper("Own goals", ownGoals, setOwnGoals)}
          </ul>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-4 bg-surface px-4 pb-1 pt-3">
        <Button size="lg" onClick={handleSubmit} disabled={loading} className="w-full">
          {loading ? <><Loader2 className="animate-spin" /> Sending</> : "Send my stats"}
        </Button>
      </div>
    </Sheet>
  );
}
