"use client";

import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";

const TIERS = [
  { min: 16, name: "Gold", color: "#C9A45C" },
  { min: 6, name: "Silver", color: "#C0C4CC" },
  { min: 1, name: "Bronze", color: "#B87333" },
];

/** One-time celebration when a player's card frame moves up a tier. */
export function UpgradeOverlay({ level, needsUpgrade, onClose }: { level: number; needsUpgrade: boolean; onClose?: () => void }) {
  const [show, setShow] = useState(needsUpgrade);

  useEffect(() => {
    if (needsUpgrade) {
      fetch("/api/profile/clear-upgrade", { method: "POST" }).catch(console.error);
    }
  }, [needsUpgrade]);

  if (!show) return null;

  const tier = TIERS.find((t) => level >= t.min) ?? TIERS[TIERS.length - 1];
  const close = () => {
    setShow(false);
    onClose?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-title"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-ground/95 px-6"
      onClick={close}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(50% 40% at 50% 45%, ${tier.color}33, transparent 70%)` }}
        aria-hidden="true"
      />
      <div className="s-reveal relative flex max-w-xs flex-col items-center text-center" onClick={(e) => e.stopPropagation()}>
        <span
          className="grid size-24 place-items-center rounded-full border-2"
          style={{ borderColor: tier.color, background: `${tier.color}1f` }}
        >
          <Trophy size={44} color={tier.color} />
        </span>
        <h2 id="upgrade-title" className="mt-6 text-[26px] font-semibold tracking-tight text-ink">
          Your card moved up
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          You reached level {level}, so your card now has a <span style={{ color: tier.color }} className="font-semibold">{tier.name}</span> frame.
        </p>
        <Button size="lg" className="mt-8 w-full" onClick={close}>
          See my card
        </Button>
      </div>
    </div>
  );
}
