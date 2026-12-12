"use client";

import { cn } from "@/lib/utils";

const STEPS = ["You", "Position", "Style"];

/**
 * Shared frame for the three sign-up steps: back, a 3-part progress bar,
 * a plain title, scrolling content and a CTA pinned to the thumb zone.
 */
export function OnboardingShell({
  step,
  title,
  subtitle,
  onBack,
  footer,
  children,
}: {
  step: 1 | 2 | 3;
  title: string;
  subtitle?: string;
  onBack: () => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="fixed inset-0 flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-contain text-ink">
      <div className="relative flex min-h-[100dvh] w-full max-w-md flex-col">
        <header className="s-topbar sticky top-0 z-30  px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
          <div className="flex min-h-11 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="s-press -ml-1 grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-white/[0.06]"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <ol className="flex flex-1 gap-1.5" aria-label={`Step ${step} of ${STEPS.length}`}>
              {STEPS.map((label, i) => (
                <li key={label} className="flex-1">
                  <span className={cn("block h-1 rounded-full transition-colors", i < step ? "bg-volt shadow-[0_0_10px_color-mix(in_srgb,var(--s-volt)_55%,transparent)]" : "bg-white/10")} />
                  <span className={cn("mt-1.5 block text-[11px] font-semibold", i + 1 === step ? "text-ink" : "text-ink-3")}>{label}</span>
                </li>
              ))}
            </ol>
            <span className="w-10 shrink-0 text-right text-[12px] font-medium text-ink-3 tabular-nums">{step}/{STEPS.length}</span>
          </div>
        </header>

        <div className="flex-1 px-4 pb-6">
          <div className="s-rise pb-5 pt-4">
            <h1 className="s-display text-[30px]">{title}</h1>
            {subtitle ? <p className="mt-1.5 text-[15px] leading-relaxed text-ink-3">{subtitle}</p> : null}
          </div>
          {children}
        </div>

        <div className="sticky bottom-0 z-30 border-t border-line bg-[linear-gradient(0deg,rgba(6,6,7,0.98)_70%,rgba(6,6,7,0.9))] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">{footer}</div>
      </div>
    </main>
  );
}
