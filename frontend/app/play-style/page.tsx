"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Battery, Check, Compass, Crosshair, Loader2, Zap, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { labelClass } from "@/components/ui/surface";
import { usePlayer, PlayStyleType } from "@/components/player-context";
import { PlayerCardArt } from "@/components/player-card-art";
import { OnboardingShell } from "@/components/onboarding-shell";
import { cn } from "@/lib/utils";

const styles: { title: PlayStyleType; copy: string; emotion: string; icon: LucideIcon }[] = [
  { title: "Speedster", copy: "Explosive pace and agility.", emotion: "Defenders hate chasing you.", icon: Zap },
  { title: "Playmaker", copy: "Creates chances. Controls the game.", emotion: "You see passes others don't.", icon: Compass },
  { title: "Poacher", copy: "Always in the right place. Finishes cold.", emotion: "One chance is enough.", icon: Crosshair },
  { title: "Box-to-Box", copy: "Covers ground. Impacts everywhere.", emotion: "Engine of the team. All game.", icon: Battery },
];

const generateSuggestions = (pos: string, style: string) => {
  if (style === "Playmaker") return ["Creative playmaker who thrives on key passes.", `A ${pos || 'player'} with vision and composure.`, "Always looking for the killer pass."];
  if (style === "Speedster") return [`Fast ${pos || 'player'}. Always looking to exploit space.`, "Explosive pace and direct attacking play.", "Relentless engine on the wing."];
  if (style === "Poacher") return ["Clinical finisher inside the box.", `Target ${pos || 'player'} with a deadly strike.`, "Right place at the right time."];
  if (style === "Box-to-Box") return [`Relentless ${pos || 'player'}. Never stops running.`, "Dominating the midfield engine room.", "Covers every blade of grass."];
  return ["Weekend baller. Here to win.", "Working hard for the team.", "Passionate player looking to compete."];
};

const REVEAL_CAPTIONS = ["", "Name on the card", "Position set", "Play style locked in", "Your card is ready"];

export default function PlayStylePage() {
  const router = useRouter();
  const { playerData, updatePlayerData, getStats } = usePlayer();

  const [selectedStyle, setSelectedStyle] = useState<PlayStyleType>(playerData?.playStyle || "Playmaker");
  const [bio, setBio] = useState(playerData?.bio || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [launchStep, setLaunchStep] = useState(0); // 0 form, 1-3 building, 4 reveal
  const [revealStep, setRevealStep] = useState(0);

  useEffect(() => {
    if (playerData) {
      queueMicrotask(() => {
        if (playerData.playStyle && playerData.playStyle !== selectedStyle) setSelectedStyle(playerData.playStyle);
        if (playerData.bio !== undefined && playerData.bio !== bio) setBio(playerData.bio);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerData]);

  const suggestions = generateSuggestions(playerData?.position || "", selectedStyle);

  const pickStyle = (title: PlayStyleType) => {
    setSelectedStyle(title);
    updatePlayerData({ playStyle: title });
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || launchStep > 0) return;
    setIsSubmitting(true);
    try {
      await updatePlayerData({ playStyle: selectedStyle, bio: bio.trim() });
      setLaunchStep(1);
      setTimeout(() => setLaunchStep(2), 700);
      setTimeout(() => setLaunchStep(3), 1400);
      setTimeout(() => {
        setLaunchStep(4);
        setTimeout(() => setRevealStep(1), 300);
        setTimeout(() => setRevealStep(2), 900);
        setTimeout(() => setRevealStep(3), 1500);
        setTimeout(() => setRevealStep(4), 2100);
      }, 2000);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  // Card reveal: the one hero moment of sign-up. Plays once.
  if (launchStep >= 1) {
    const ready = launchStep === 4 && revealStep >= 4;
    return (
      <main className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-ground px-6 text-ink">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_45%,rgba(201,164,92,0.18),transparent_70%)]" aria-hidden="true" />
        {launchStep < 4 ? (
          <div className="relative text-center" role="status">
            <Loader2 className="mx-auto mb-4 animate-spin text-volt" size={28} />
            <p className="text-[17px] font-semibold">
              {launchStep === 1 ? "Reading your profile" : launchStep === 2 ? "Setting your rating" : "Printing your card"}
            </p>
          </div>
        ) : (
          <div className="relative flex w-full max-w-[300px] flex-col items-center">
            <div className="s-reveal w-[260px]">
              <PlayerCardArt
                name={revealStep >= 1 ? playerData?.fullName || "Your name" : "???"}
                rating={playerData?.rating || 60}
                position={revealStep >= 2 ? playerData?.position || "CAM" : "?"}
                playStyle={revealStep >= 3 ? selectedStyle : "???"}
                avatar={revealStep >= 4 ? playerData?.avatar || undefined : undefined}
                stats={getStats()}
              />
            </div>
            <p className="mt-6 h-6 text-[15px] font-semibold text-gold-soft" aria-live="polite">{REVEAL_CAPTIONS[revealStep]}</p>
            <Button size="lg" className={cn("mt-6 w-full transition-opacity", ready ? "opacity-100" : "pointer-events-none opacity-0")} onClick={() => router.push("/home")}>
              Let&apos;s play
            </Button>
          </div>
        )}
      </main>
    );
  }

  return (
    <OnboardingShell
      step={3}
      title="How do you play?"
      subtitle="Pick the style that sounds most like you. You can change it later."
      onBack={() => router.push("/position")}
      footer={
        <Button type="submit" form="style-form" disabled={isSubmitting} size="lg" className="w-full">
          {isSubmitting ? <><Loader2 className="animate-spin" /> Saving</> : "Create my card"}
        </Button>
      }
    >
      <form id="style-form" onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Play style">
          {styles.map((style, i) => {
            const active = style.title === selectedStyle;
            const Icon = style.icon;
            return (
              <button
                key={style.title}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => pickStyle(style.title)}
                className={cn(
                  "s-press s-rise flex min-h-[148px] flex-col rounded-3xl border p-4 text-left",
                  active ? "border-volt bg-volt/[0.08]" : "border-line bg-surface hover:bg-raised",
                )}
                style={{ "--i": i + 1 } as React.CSSProperties}
              >
                <span className="flex w-full items-start justify-between">
                  <span className={cn("grid size-10 place-items-center rounded-full", active ? "bg-volt text-volt-ink" : "bg-white/[0.06] text-ink-2")}>
                    <Icon size={20} />
                  </span>
                  {active && <Check size={18} strokeWidth={2.5} className="text-volt" aria-hidden="true" />}
                </span>
                <span className="mt-3 text-[16px] font-semibold">{style.title}</span>
                <span className="mt-0.5 text-[13px] leading-snug text-ink-3">{active ? style.emotion : style.copy}</span>
              </button>
            );
          })}
        </div>

        <section className="s-rise" style={{ "--i": 5 } as React.CSSProperties}>
          <div className="flex items-baseline justify-between">
            <label htmlFor="bio" className={labelClass}>Bio <span className="font-normal text-ink-3">(optional)</span></label>
            <span className={cn("text-[12px] tabular-nums", bio.length >= 120 ? "text-live" : "text-ink-3")}>{bio.length}/120</span>
          </div>
          <textarea
            id="bio"
            maxLength={120}
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A line for the back of your card"
            className="w-full resize-none rounded-2xl border border-line bg-raised px-4 py-3 text-[16px] leading-relaxed text-ink outline-none placeholder:text-ink-3 focus:border-volt/60 focus:ring-2 focus:ring-volt/20"
          />
          <p className="mb-2 mt-3 text-[13px] text-ink-3">Or tap one to use it</p>
          <div className="space-y-2">
            {suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => setBio(sug)}
                className="s-press block w-full rounded-2xl bg-white/[0.04] px-4 py-3 text-left text-[14px] text-ink-2 hover:bg-white/[0.08]"
              >
                {sug}
              </button>
            ))}
          </div>
        </section>
      </form>
    </OnboardingShell>
  );
}
