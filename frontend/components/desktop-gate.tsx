"use client";

import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  DESKTOP_ATTR,
  FINE_POINTER_QUERY,
  TOUCH_QUERY,
  isDesktopDevice,
  isDesktopExempt,
} from "@/lib/desktop-gate";

function subscribe(notify: () => void) {
  const queries = [FINE_POINTER_QUERY, TOUCH_QUERY].map((q) => window.matchMedia(q));
  queries.forEach((q) => q.addEventListener("change", notify));
  window.addEventListener("resize", notify);
  return () => {
    queries.forEach((q) => q.removeEventListener("change", notify));
    window.removeEventListener("resize", notify);
  };
}

/**
 * Wraps the whole app. On desktop the app subtree is unmounted after hydration
 * (no realtime sockets or polling) and the gate screen is shown. The inline
 * <head> script has already set the attribute, so CSS hides the app before the
 * first paint.
 */
export function DesktopGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  // Server snapshot is "not desktop" so hydration matches the server HTML.
  const desktop = useSyncExternalStore(subscribe, isDesktopDevice, () => false);
  const exempt = isDesktopExempt(pathname);
  const gated = desktop && !exempt;

  // Compute from scratch (not from the hydration-time snapshot) so the
  // attribute the inline script set is never cleared during hydration.
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute(DESKTOP_ATTR, isDesktopDevice() && !exempt);
  }, [desktop, exempt]);

  return (
    <>
      <DesktopGateScreen active={gated} pathname={pathname} />
      <div className="stryk-app">{gated ? null : children}</div>
    </>
  );
}

type Matrix = boolean[][];

/** Where phones should land after scanning. */
const PUBLIC_ORIGIN = "https://stryk.games";

function useQrMatrix(active: boolean, pathname: string) {
  const [qr, setQr] = useState<{ url: string; matrix: Matrix } | null>(null);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    // Always the public site (never localhost or a preview host), same page.
    const url = new URL(window.location.pathname + window.location.search, PUBLIC_ORIGIN).href;
    // Loaded only on desktop: never part of the phone bundle.
    import("qrcode-generator").then(({ default: qrcode }) => {
      if (cancelled) return;
      const code = qrcode(0, "M");
      code.addData(url);
      code.make();
      const n = code.getModuleCount();
      const matrix = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => code.isDark(r, c)));
      setQr({ url, matrix });
    });
    return () => { cancelled = true; };
  }, [active, pathname]);
  return qr;
}

function isFinder(r: number, c: number, n: number) {
  const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
  return inBox(0, 0) || inBox(0, n - 7) || inBox(n - 7, 0);
}

/* Lightly rounded modules: still decodes reliably at small sizes (checked with OpenCV). */
function QrMark({ matrix, label }: { matrix: Matrix; label: string }) {
  const n = matrix.length;
  const ink = "#0B0A08";
  const eyes = [[0, 0], [0, n - 7], [n - 7, 0]];
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} role="img" aria-label={label} className="size-full" shapeRendering="geometricPrecision">
      {matrix.flatMap((row, r) =>
        row.map((dark, c) =>
          dark && !isFinder(r, c, n) ? (
            <rect key={`${r}-${c}`} x={c + 0.04} y={r + 0.04} width={0.92} height={0.92} rx={0.15} fill={ink} />
          ) : null,
        ),
      )}
      {eyes.map(([r, c]) => (
        <g key={`${r}-${c}`}>
          <rect x={c + 0.5} y={r + 0.5} width={6} height={6} rx={0.5} fill="none" stroke={ink} strokeWidth={1} />
          <rect x={c + 2} y={r + 2} width={3} height={3} rx={0.45} fill={ink} />
        </g>
      ))}
    </svg>
  );
}

const IOS_STEPS = [
  <>Open this link in <b className="font-semibold text-[#EFE8D6]">Safari</b></>,
  <>Tap <b className="font-semibold text-[#EFE8D6]">Share</b> <ShareGlyph />, then <b className="font-semibold text-[#EFE8D6]">Add to Home Screen</b></>,
  <>Tap <b className="font-semibold text-[#EFE8D6]">Add</b> and launch STRYK from your Home Screen</>,
];
const ANDROID_STEPS = [
  <>Open this link in <b className="font-semibold text-[#EFE8D6]">Chrome</b></>,
  <>Tap the <b className="font-semibold text-[#EFE8D6]">⋮</b> menu, then <b className="font-semibold text-[#EFE8D6]">Install app</b> or <b className="font-semibold text-[#EFE8D6]">Add to Home screen</b></>,
  <>Confirm <b className="font-semibold text-[#EFE8D6]">Install</b> and open STRYK from your apps</>,
];

function ShareGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="inline-block size-[13px] -translate-y-px align-middle text-[#EFE8D6]">
      <path d="M8 1.5v8M5 4.3 8 1.5l3 2.8M4.5 6.5H3.5v7.5h9V6.5h-1" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Steps({ title, steps }: { title: string; steps: ReactNode[] }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#C9A45C]">{title}</p>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3 text-[13px] leading-snug text-[#EFE8D6]/60">
            <span className="font-display text-[15px] leading-[1.1] text-[#C9A45C]">{String(i + 1).padStart(2, "0")}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Thin gold pitch markings: centre circle, halfway line and boxes. */
function PitchLines() {
  return (
    <svg viewBox="0 0 680 1050" aria-hidden="true" className="absolute right-[-6%] top-1/2 h-[118%] -translate-y-1/2 opacity-[0.11]">
      <g fill="none" stroke="#C9A45C" strokeWidth="2">
        <rect x="20" y="20" width="640" height="1010" rx="4" />
        <line x1="20" y1="525" x2="660" y2="525" />
        <circle cx="340" cy="525" r="92" />
        <circle cx="340" cy="525" r="4" fill="#C9A45C" />
        <rect x="138" y="20" width="404" height="165" />
        <rect x="248" y="20" width="184" height="55" />
        <path d="M268 185a92 92 0 0 0 144 0" />
        <rect x="138" y="865" width="404" height="165" />
        <rect x="248" y="975" width="184" height="55" />
        <path d="M268 865a92 92 0 0 1 144 0" />
      </g>
    </svg>
  );
}

/* Gate imagery uses CSS backgrounds: browsers skip them inside display:none,
   so phones never download desktop-only assets. */
function PhoneMock() {
  return (
    <div className="relative motion-safe:animate-[stryk-gate-float_8s_ease-in-out_infinite]">
      <div aria-hidden="true" className="absolute -inset-16 rounded-full bg-[radial-gradient(closest-side,rgba(201,164,92,0.28),transparent)]" />
      <div className="relative w-[300px] rounded-[54px] bg-gradient-to-b from-[#3A3226] via-[#16130E] to-[#2A241A] p-[10px] shadow-[0_60px_120px_-40px_rgba(0,0,0,0.9),0_0_0_1px_rgba(201,164,92,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] rotate-[-4deg]">
        <div className="relative aspect-[9/19.5] overflow-hidden rounded-[44px] bg-black">
          <div className="absolute inset-0 bg-[url(/landing_page_bg.mobile.webp)] bg-cover bg-[position:74%_center]" />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
          <div className="absolute left-1/2 top-3 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
          <div className="absolute left-6 top-14 h-[15px] aspect-[1400/167] bg-[url(/stryk-wordmark.webp)] bg-contain bg-no-repeat" />
          <div className="absolute inset-x-5 bottom-7 space-y-2.5">
            <div className="flex h-12 items-center justify-center rounded-full bg-[#D4F829] font-display text-xl tracking-wide text-[#111]">JOIN STRYK</div>
            <div className="flex h-12 items-center justify-center rounded-full border border-white/25 bg-black/30 font-display text-xl tracking-wide text-white backdrop-blur-sm">SIGN IN</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DesktopGateScreen({ active, pathname }: { active: boolean; pathname: string }) {
  const qr = useQrMatrix(active, pathname);
  const shownUrl = qr ? qr.url.replace(/^https?:\/\//, "").replace(/\/$/, "") : "stryk.games";

  return (
    <section className="stryk-desktop-gate" aria-label="STRYK is a mobile app">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_78%_45%,rgba(162,139,82,0.16),transparent_70%),radial-gradient(ellipse_50%_45%_at_8%_0%,rgba(26,54,29,0.45),transparent_70%),linear-gradient(180deg,#0A0907,#050505)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[58%] overflow-hidden">
        <PitchLines />
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[1180px] flex-col px-12 py-10">
        <header className="flex items-center justify-between">
          <div role="img" aria-label="STRYK" className="h-6 aspect-[1400/167] bg-[url(/stryk-wordmark.webp)] bg-contain bg-no-repeat" />
          <span className="text-[10px] font-bold uppercase tracking-[0.32em] text-[#EFE8D6]/45">Your football identity</span>
        </header>

        <div className="grid flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-16 py-12">
          <div className="max-w-[600px]">
            <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.32em] text-[#C9A45C]">
              <span className="h-px w-10 bg-[#C9A45C]/60" />
              Mobile only · Made for matchday
            </p>
            <h1 className="mt-6 font-display text-[clamp(64px,7.4vw,112px)] uppercase leading-[0.86] tracking-[0.005em] text-[#F4EEDF]">
              STRYK lives
              <br />
              on your{" "}
              <span className="bg-[linear-gradient(100deg,#F6DE9C_0%,#C9A45C_45%,#8C6A2E_100%)] bg-clip-text text-transparent">phone.</span>
            </h1>
            <p className="mt-6 max-w-[460px] text-[15px] leading-relaxed text-[#EFE8D6]/60">
              Your player card, your matches, your squad. Scan the code to open STRYK on your phone, then add it to your Home Screen for the full app.
            </p>

            <div className="mt-10 flex items-center gap-7">
              <div className="relative size-[176px] shrink-0 rounded-[28px] bg-[#EFE8D6] p-4 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.8),0_0_0_1px_rgba(201,164,92,0.5),0_0_0_7px_rgba(201,164,92,0.08)]">
                {qr ? (
                  <QrMark matrix={qr.matrix} label={`QR code: open ${shownUrl} on your phone`} />
                ) : (
                  <div className="size-full animate-pulse rounded-xl bg-[#0B0A08]/10" />
                )}
              </div>
              <div>
                <p className="font-display text-[28px] leading-none tracking-wide text-[#F4EEDF]">Scan to open</p>
                <p className="mt-2 text-[13px] text-[#EFE8D6]/55">Point your phone camera at the code.</p>
                <p className="mt-4 inline-flex max-w-[300px] items-center gap-2 truncate rounded-full border border-[#C9A45C]/25 bg-white/[0.03] px-3.5 py-1.5 text-[12px] text-[#EFE8D6]/70">
                  <span className="size-1.5 shrink-0 rounded-full bg-[#D4F829]" />
                  <span className="truncate">{shownUrl}</span>
                </p>
              </div>
            </div>

            <div className="mt-12 grid max-w-[560px] grid-cols-2 gap-10 border-t border-[#C9A45C]/15 pt-8">
              <Steps title="iPhone · Safari" steps={IOS_STEPS} />
              <Steps title="Android · Chrome" steps={ANDROID_STEPS} />
            </div>
          </div>

          <div className="relative hidden pr-6 min-[1100px]:block">
            <PhoneMock />
          </div>
        </div>

        <footer className="flex items-center justify-between text-[11px] tracking-wide text-[#EFE8D6]/35">
          <span>Already installed? Open STRYK from your Home Screen.</span>
          <span>stryk.games</span>
        </footer>
      </div>
    </section>
  );
}
