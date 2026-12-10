"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignInButton, SignUpButton, useAuth } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PlayerCardArt } from "@/components/player-card-art";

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
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-ground text-ink"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_38%,rgba(201,164,92,0.16),transparent_70%)]"
        aria-hidden="true"
      />

      <section className="relative mx-auto flex h-full w-full max-w-md flex-col px-6 pb-8 pt-6">
        <img src="/stryk-wordmark.webp" alt="STRYK" width={134} height={16} className="s-rise h-4 w-auto self-start" />

        <div className="flex flex-1 flex-col items-center justify-center py-6">
          <div className="s-reveal w-[200px]" aria-hidden="true">
            <PlayerCardArt name="Your name" rating={82} position="ST" playStyle="Poacher" stats={SAMPLE_STATS} />
          </div>
          <h1 className="s-rise mt-8 text-center text-[30px] font-semibold leading-[1.1] tracking-tight" style={{ "--i": 2 } as React.CSSProperties}>
            Your football,<br />on one card.
          </h1>
          <p className="s-rise mt-3 max-w-[300px] text-center text-[15px] leading-relaxed text-ink-2" style={{ "--i": 3 } as React.CSSProperties}>
            Find games near you, track every goal and assist, and watch your rating grow.
          </p>
        </div>

        <div className="s-rise flex flex-col gap-3" style={{ "--i": 4 } as React.CSSProperties}>
          {isLoaded && isSignedIn ? (
            <Button size="lg" className="w-full" onClick={() => router.push("/sync")}>
              Open STRYK <ArrowRight />
            </Button>
          ) : (
            <>
              <SignUpButton mode="modal" forceRedirectUrl="/sync" fallbackRedirectUrl="/sync">
                <Button size="lg" className="w-full">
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
