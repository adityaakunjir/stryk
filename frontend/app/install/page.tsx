import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { InstallApp } from "@/components/install-app";

export default function InstallPage() {
  return (
    <main
      className="fixed inset-0 z-10 overflow-y-auto overscroll-contain px-4 text-ink"
      style={{ paddingTop: "max(12px, env(safe-area-inset-top))", paddingBottom: "calc(32px + env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto max-w-md">
        <Link href="/" aria-label="Back" className="s-press -ml-1 grid size-11 place-items-center rounded-full text-ink hover:bg-white/[0.06]">
          <ChevronLeft size={22} />
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pwa/icon-192.png" alt="" width={72} height={72} className="mt-4 rounded-[20px]" />
        <h1 className="s-display s-slant mt-5 text-[38px] leading-[0.95] uppercase">Put STRYK on your home screen</h1>
        <p className="mb-6 mt-2 text-[15px] text-ink-2">One tap to your card and your games. No app store needed.</p>
        <InstallApp />
      </div>
    </main>
  );
}
