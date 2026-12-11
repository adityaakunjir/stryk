"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { toast } from "sonner";
import { apiErrorText } from "@/lib/api-error";

interface CloseMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchId: string;
  teamAName?: string;
  teamBName?: string;
}

export function CloseMatchModal({ isOpen, onClose, matchId, teamAName = "Team A", teamBName = "Team B" }: CloseMatchModalProps) {
  const [scoreA, setScoreA] = useState<string>("");
  const [scoreB, setScoreB] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload: any = {};
      if (scoreA !== "" && !isNaN(Number(scoreA))) {
        payload.teamAScore = Number(scoreA);
      }
      if (scoreB !== "" && !isNaN(Number(scoreB))) {
        payload.teamBScore = Number(scoreB);
      }

      const res = await fetch(`/api/matches/${matchId}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: Object.keys(payload).length > 0 ? JSON.stringify(payload) : undefined,
      });

      const data = await res.json();
      if (data.success) {
        toast.success("Game ended. Players can now add their stats.");
        onClose();
        // Pusher event will handle the redirect/UI update
      } else {
        toast.error(apiErrorText(data, "Couldn't end the game. Try again."));
      }
    } catch (err) {
      console.error(err);
      toast.error("Couldn't reach STRYK. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const scoreInput = (label: string, value: string, set: (v: string) => void) => (
    <label className="flex flex-1 flex-col items-center gap-2">
      <span className="max-w-full truncate text-[13px] font-medium text-ink-2" title={label}>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={99}
        value={value}
        onChange={(e) => set(e.target.value.replace(/[^0-9]/g, "").slice(0, 2))}
        placeholder="0"
        className="h-20 w-full rounded-3xl border border-line bg-raised text-center font-display text-[44px] text-ink outline-none placeholder:text-ink-3 focus:border-volt/60 focus:ring-2 focus:ring-volt/20"
      />
    </label>
  );

  return (
    <Sheet open={isOpen} onClose={onClose} title="End this game">
      <p className="-mt-1 text-[14px] text-ink-3">Add the final score if you have it. Every player is then asked for their stats.</p>
      <div className="mt-5 flex items-end gap-3">
        {scoreInput(teamAName, scoreA, setScoreA)}
        <span className="pb-6 font-display text-[28px] text-ink-3" aria-hidden="true">–</span>
        {scoreInput(teamBName, scoreB, setScoreB)}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" onClick={onClose} disabled={loading}>Not yet</Button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="s-press flex h-12 items-center justify-center gap-2 rounded-full bg-live text-[15px] font-semibold text-ground disabled:opacity-50"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : "End game"}
        </button>
      </div>
    </Sheet>
  );
}
