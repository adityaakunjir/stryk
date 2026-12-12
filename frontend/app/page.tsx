"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignInButton, SignUpButton, useAuth } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PlayerCardArt } from "@/components/player-card-art";
import { TiltCard } from "@/components/motion-bits";

const TICKER = ["Real matches", "Real stats", "Your card", "Climb the ranks", "Pick your squad", "Every goal counts"];

const SAMPLE_STATS = [
  { label: "PAC", value: 84 },
  { label: "SHO", value: 78 },
  { label: "PAS", value: 81 },
  { label: "DRI", value: 86 },
  { label: "DEF", value: 52 },
  { label: "PHY", value: 74 },
];

export default function Landing() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useAuth();

  return (
    <main
      className="relative flex h-dvh w-full flex-col overflow-hidden text-ink"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="s-spotlight-gold pointer-events-none absolute left-1/2 top-[30%] size-[520px] -translate-x-1/2 -translate-y-1/2" aria-hidden="true" />

      <section className="relative mx-auto flex h-full w-full max-w-md flex-col px-6 pb-8 pt-6">
        <div className="s-rise flex items-center justify-between">
          <img src="/stryk-wordmark.webp" alt="STRYK" width={134} height={16} className="h-4 w-auto" />
          <span className="flex items-center gap-1.5 rounded-full border border-volt/30 bg-volt/[0.08] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-volt">
            <span className="s-live-dot size-1.5" aria-hidden="true" /> Matchday
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-4">
          <div className="s-reveal w-[210px]" aria-hidden="true">
            <div className="s-float">
              <TiltCard>
                <PlayerCardArt name="Your name" rating={82} position="ST" playStyle="Poacher" stats={SAMPLE_STATS} foil="loop" />
              </TiltCard>
            </div>
            <span className="mx-auto mt-2 block h-3 w-3/4 rounded-[50%] bg-black/70 blur-[4px]" />
          </div>
          <h1 className="s-rise mt-6 text-center" style={{ "--i": 2 } as React.CSSProperties}>
            <span className="s-display s-slant block text-[50px]">Your football,</span>
            <span className="s-display s-slant s-volt-text block text-[50px]">on one card.</span>
          </h1>
          <p className="s-rise mt-3 max-w-[300px] text-center text-[15px] leading-relaxed text-ink-2" style={{ "--i": 3 } as React.CSSProperties}>
            Find games near you, track every goal and assist, and watch your rating grow.
          </p>
        </div>

        <div className="s-rise -mx-6 mb-5 overflow-hidden border-y border-line bg-black/30 py-2" style={{ "--i": 3 } as React.CSSProperties} aria-hidden="true">
          <div className="s-marquee">
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i} className="flex shrink-0 items-center gap-3 px-3 font-display text-[18px] uppercase tracking-[0.06em] text-ink-2">
                {t} <span className="size-1.5 rounded-full bg-volt" />
              </span>
            ))}
          </div>
        </div>

        <div className="s-rise flex flex-col gap-3" style={{ "--i": 4 } as React.CSSProperties}>
          {isLoaded && isSignedIn ? (
            <Button size="lg" className="s-shine w-full" onClick={() => router.push("/sync")}>
              Open STRYK <ArrowRight />
            </Button>
          ) : (
            <>
              <SignUpButton mode="modal" forceRedirectUrl="/sync" fallbackRedirectUrl="/sync">
                <Button size="lg" className="s-shine w-full">
                  Make my card <ArrowRight />
                </Button>
              </SignUpButton>
              <SignInButton mode="modal" forceRedirectUrl="/sync" fallbackRedirectUrl="/sync">
                <Button size="lg" variant="outline" className="w-full">
                  I already have an account
                </Button>
              </SignInButton>
            </>
          )}
          <Link href="/install" className="mt-1 py-2 text-center text-[13px] text-ink-3 underline underline-offset-4 hover:text-ink-2">
            Install STRYK on your phone
          </Link>
        </div>
      </section>
    </main>
  );
}
