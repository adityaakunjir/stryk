"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("STRYK Error Boundary:", error);
  }, [error]);

  return (
    <main className="fixed inset-0 flex items-center justify-center bg-ground px-6 text-ink">
      <div className="s-rise flex w-full max-w-xs flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-live/10 text-live">
          <TriangleAlert size={28} />
        </span>
        <h1 className="mt-5 text-[24px] font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Your card and games are safe. Try again, and if it keeps happening, head back home.</p>
        {error?.digest ? <p className="mt-2 font-mono text-[11px] text-ink-3">Error {error.digest}</p> : null}
        <button onClick={reset} className="s-press mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-volt text-[15px] font-semibold text-volt-ink">
          <RotateCcw size={18} /> Try again
        </button>
        <Link href="/home" className="mt-2 flex min-h-11 items-center text-[14px] font-medium text-ink-3 hover:text-ink-2">Back to home</Link>
      </div>
    </main>
  );
}
