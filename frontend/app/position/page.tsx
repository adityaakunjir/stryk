"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Check, Footprints, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Surface, labelClass } from "@/components/ui/surface";
import { usePlayer } from "@/components/player-context";
import { OnboardingShell } from "@/components/onboarding-shell";
import { cn } from "@/lib/utils";

const positions = [
  { code: "GK", name: "Goalkeeper", x: 50, y: 90 },
  { code: "LB", name: "Left Back", x: 18, y: 74 },
  { code: "CB", name: "Center Back", x: 38, y: 78 },
  { code: "CB_R", name: "Center Back", codeDisplay: "CB", x: 62, y: 78 },
  { code: "RB", name: "Right Back", x: 82, y: 74 },
  { code: "CDM", name: "Defensive Midfielder", x: 50, y: 60 },
  { code: "LM", name: "Left Midfielder", x: 20, y: 46 },
  { code: "CM", name: "Center Midfielder", x: 38, y: 47 },
  { code: "CM_R", name: "Center Midfielder", codeDisplay: "CM", x: 62, y: 47 },
  { code: "RM", name: "Right Midfielder", x: 80, y: 46 },
  { code: "CAM", name: "Attacking Midfielder", x: 50, y: 32 },
  { code: "LW", name: "Left Winger", x: 22, y: 18 },
  { code: "ST", name: "Striker", x: 50, y: 14 },
  { code: "RW", name: "Right Winger", x: 78, y: 18 },
];

const positionRoles: Record<string, { role: string; desc: string }> = {
  "GK": { role: "Shot Stopper", desc: "Commands the box, last line of defense" },
  "LB": { role: "Wing Back", desc: "Defends the flank, overlaps attack" },
  "CB": { role: "Defensive Anchor", desc: "Wins aerial duels, organizes backline" },
  "RB": { role: "Wing Back", desc: "Defends the flank, overlaps attack" },
  "CDM": { role: "Holding Mid", desc: "Breaks up play, shields defense" },
  "LM": { role: "Wide Mid", desc: "Provides width, crosses the ball" },
  "CM": { role: "Box-to-Box", desc: "Controls possession, links play" },
  "RM": { role: "Wide Mid", desc: "Provides width, crosses the ball" },
  "CAM": { role: "Playmaker", desc: "Creates chances, operates between lines" },
  "LW": { role: "Wide Attacker", desc: "Fast, cuts inside to shoot" },
  "ST": { role: "Target Man", desc: "Scores goals, leads the line" },
  "RW": { role: "Wide Attacker", desc: "Fast, cuts inside to shoot" },
};

const smartSecondary: Record<string, string[]> = {
  "GK": [],
  "LB": ["LM", "CB", "CDM"],
  "CB": ["CDM", "RB", "LB"],
  "RB": ["RM", "CB", "CDM"],
  "CDM": ["CM", "CB"],
  "LM": ["LW", "LB", "CM"],
  "CM": ["CDM", "CAM", "LM", "RM"],
  "RM": ["RW", "RB", "CM"],
  "CAM": ["CM", "LW", "RW", "ST"],
  "LW": ["LM", "ST", "CAM"],
  "ST": ["LW", "RW", "CAM"],
  "RW": ["RM", "ST", "CAM"],
};

const uniquePositions = positions.reduce((acc, p) => {
  const code = p.codeDisplay || p.code;
  if (!acc.some((x) => x.code === code)) acc.push({ code, name: p.name });
  return acc;
}, [] as { code: string; name: string }[]);

export default function PositionPage() {
  const router = useRouter();
  const { playerData, updatePlayerData } = usePlayer();

  const [selectedPosition, setSelectedPosition] = useState(playerData?.position || "CAM");
  const [secondaryPosition, setSecondaryPosition] = useState(playerData?.secondaryPosition || "");
  const [strongFoot, setStrongFoot] = useState<"Left" | "Right">(playerData?.strongFoot || "Left");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (playerData) {
      queueMicrotask(() => {
        if (playerData.position && playerData.position !== selectedPosition) setSelectedPosition(playerData.position);
        if (playerData.secondaryPosition !== undefined && playerData.secondaryPosition !== secondaryPosition) setSecondaryPosition(playerData.secondaryPosition);
        if (playerData.strongFoot && playerData.strongFoot !== strongFoot) setStrongFoot(playerData.strongFoot);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerData]);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    updatePlayerData({ position: selectedPosition, secondaryPosition, strongFoot });
    setTimeout(() => {
      setIsSuccess(true);
      setTimeout(() => router.push("/play-style"), 500);
    }, 400);
  };

  const handleSelectPosition = (code: string) => {
    const cleanCode = code.split("_")[0];
    setSelectedPosition(cleanCode);
    let newSec = secondaryPosition;
    if (secondaryPosition === cleanCode) {
      setSecondaryPosition("");
      newSec = "";
    }
    updatePlayerData({ position: cleanCode, secondaryPosition: newSec });
  };

  const setSecondary = (code: string) => {
    setSecondaryPosition(code);
    updatePlayerData({ secondaryPosition: code });
  };

  const setFoot = (foot: "Left" | "Right") => {
    setStrongFoot(foot);
    updatePlayerData({ strongFoot: foot });
  };

  const roleInfo = positionRoles[selectedPosition] || positionRoles["CAM"];
  const suggestedSecondaries = smartSecondary[selectedPosition] || [];
  const otherPositions = uniquePositions.filter((p) => p.code !== selectedPosition && !suggestedSecondaries.includes(p.code));

  return (
    <OnboardingShell
      step={2}
      title="Where do you play?"
      subtitle="Tap your main position. Hosts use it to balance teams."
      onBack={() => router.push("/identity")}
      footer={
        <Button type="submit" form="position-form" disabled={isSubmitting || isSuccess} size="lg" className="w-full">
          {isSuccess ? <><Check /> Saved</> : isSubmitting ? <><Loader2 className="animate-spin" /> Saving</> : "Continue"}
        </Button>
      }
    >
      <form id="position-form" onSubmit={handleNext} className="space-y-6">
        {/* Pitch: attack at the top, keeper at the bottom. */}
        <Surface className="s-rise overflow-hidden p-3" style={{ "--i": 1 } as React.CSSProperties}>
          <div className="relative aspect-[4/5] w-full rounded-2xl bg-[#0f0f12]" role="radiogroup" aria-label="Main position">
            <div className="pointer-events-none absolute inset-3 rounded-lg border border-white/10" aria-hidden="true">
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
              <div className="absolute left-1/2 top-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
              <div className="absolute left-1/2 top-0 h-[16%] w-[48%] -translate-x-1/2 border-x border-b border-white/10" />
              <div className="absolute bottom-0 left-1/2 h-[16%] w-[48%] -translate-x-1/2 border-x border-t border-white/10" />
            </div>
            {positions.map((p) => {
              const displayCode = p.codeDisplay || p.code.split("_")[0];
              const isActive = selectedPosition === displayCode;
              const isSecondary = secondaryPosition === displayCode;
              return (
                <button
                  key={p.code}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  aria-label={`${p.name} (${displayCode})`}
                  onClick={() => handleSelectPosition(p.code)}
                  className={cn(
                    "s-press absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[12px] font-bold",
                    isActive
                      ? "z-10 bg-volt text-volt-ink ring-4 ring-volt/20"
                      : isSecondary
                        ? "border border-volt/60 bg-raised text-volt"
                        : "border border-line-strong bg-raised text-ink-2 hover:text-ink",
                  )}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                >
                  {displayCode}
                </button>
              );
            })}
          </div>
          <div className="px-1 pb-1 pt-3" aria-live="polite">
            <p className="text-[17px] font-semibold">
              {selectedPosition} <span className="font-normal text-ink-3">· {roleInfo.role}</span>
            </p>
            <p className="mt-0.5 text-[14px] text-ink-3">{roleInfo.desc}</p>
          </div>
        </Surface>

        <section className="s-rise" style={{ "--i": 2 } as React.CSSProperties}>
          <p className={labelClass}>Second position <span className="font-normal text-ink-3">(optional)</span></p>
          <div className="flex flex-wrap gap-2">
            {suggestedSecondaries.map((pos) => (
              <button
                key={pos}
                type="button"
                aria-pressed={secondaryPosition === pos}
                onClick={() => setSecondary(secondaryPosition === pos ? "" : pos)}
                className={cn(
                  "s-press h-10 rounded-full px-4 text-[14px] font-semibold",
                  secondaryPosition === pos ? "bg-ink text-ground" : "bg-white/[0.06] text-ink-2 hover:bg-white/[0.1]",
                )}
              >
                {pos}
              </button>
            ))}
            <select
              aria-label="Another position"
              value={otherPositions.some((p) => p.code === secondaryPosition) ? secondaryPosition : ""}
              onChange={(e) => setSecondary(e.target.value)}
              className={cn(
                "h-10 rounded-full border-0 px-4 text-[14px] font-semibold outline-none [color-scheme:dark]",
                otherPositions.some((p) => p.code === secondaryPosition) ? "bg-ink text-ground" : "bg-white/[0.06] text-ink-2",
              )}
            >
              <option value="">Other…</option>
              {otherPositions.map((p) => (
                <option key={p.code} value={p.code}>{p.code} · {p.name}</option>
              ))}
            </select>
            {secondaryPosition && (
              <button type="button" onClick={() => setSecondary("")} className="h-10 px-2 text-[14px] font-semibold text-ink-3">Clear</button>
            )}
          </div>
        </section>

        <section className="s-rise" style={{ "--i": 3 } as React.CSSProperties}>
          <p className={labelClass}>Stronger foot</p>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-white/[0.06] p-1" role="radiogroup" aria-label="Stronger foot">
            {(["Left", "Right"] as const).map((foot) => (
              <button
                key={foot}
                type="button"
                role="radio"
                aria-checked={strongFoot === foot}
                onClick={() => setFoot(foot)}
                className={cn(
                  "s-press flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-semibold",
                  strongFoot === foot ? "bg-ink text-ground" : "text-ink-2",
                )}
              >
                <Footprints size={16} style={foot === "Right" ? { transform: "scaleX(-1)" } : undefined} /> {foot}
              </button>
            ))}
          </div>
        </section>
      </form>
    </OnboardingShell>
  );
}
