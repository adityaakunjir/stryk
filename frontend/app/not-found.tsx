import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="fixed inset-0 flex items-center justify-center bg-ground px-6 text-ink">
      <div className="s-rise flex w-full max-w-xs flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-white/[0.06] text-ink-2">
          <Compass size={28} />
        </span>
        <h1 className="mt-5 text-[24px] font-semibold tracking-tight">This page is offside</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">The link may be old, or the page has moved.</p>
        <Link href="/home" className="s-press mt-8 flex h-12 w-full items-center justify-center rounded-full bg-volt text-[15px] font-semibold text-volt-ink">
          Back to STRYK
        </Link>
      </div>
    </main>
  );
}
