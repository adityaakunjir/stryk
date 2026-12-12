import * as React from "react";
import { cn } from "@/lib/utils";

/** The one card container: flat raised panel, hairline border, 24px radius. */
export function Surface({ className, tone = "surface", ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: "surface" | "raised" }) {
  return (
    <div
      className={cn("rounded-3xl", tone === "raised" ? "s-card-raised" : "s-card", className)}
      {...props}
    />
  );
}

/** Section title row with an optional trailing link or action. */
export function SectionHeader({ title, count, action }: { title: string; count?: number; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-ink">
        <span aria-hidden="true" className="h-4 w-1.5 -skew-x-12 rounded-[2px] bg-volt" />
        <span className="s-display text-[22px] tracking-[0.03em]">{title}</span>
        {count ? (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-volt px-1.5 text-[11px] font-bold text-volt-ink tabular-nums">{count}</span>
        ) : null}
      </h2>
      {action}
    </div>
  );
}

/** Number over label. Numbers are tabular so they never jitter. */
export function Stat({ value, label, className }: { value: React.ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="font-display text-[30px] leading-none text-ink tabular-nums">{value}</div>
      <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3">{label}</div>
    </div>
  );
}

/** Filter chip. Selected chips are ink-filled; volt stays reserved for actions. */
export function Chip({ selected, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "s-press h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold",
        selected ? "bg-volt text-volt-ink shadow-[0_6px_18px_-8px_rgba(212,248,41,0.7)]" : "border border-line bg-white/[0.04] text-ink-2 hover:bg-white/[0.08]",
        className,
      )}
      {...props}
    />
  );
}

/** Text inputs: 16px so iOS never zooms, volt focus ring. */
export const fieldClass =
  "h-12 w-full rounded-2xl border border-line bg-black/30 px-4 text-[16px] text-ink placeholder:text-ink-3 outline-none transition-colors focus:border-volt/60 focus:ring-2 focus:ring-volt/20 [color-scheme:dark]";
export const labelClass = "mb-1.5 block text-[13px] font-medium text-ink-2";

/** Screen title row used by tab destinations (Play, Ranks, Profile). */
export function ScreenTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <h1 className="s-display s-slant text-[40px] leading-none">
        {title}
        <span aria-hidden="true" className="ml-1 inline-block size-2.5 -translate-y-0.5 rounded-full bg-volt align-baseline shadow-[0_0_12px_rgba(212,248,41,0.8)]" />
      </h1>
      {children ? <div className="flex items-center gap-1">{children}</div> : null}
    </div>
  );
}

/** Header for pushed screens: back button, title, optional trailing actions. */
export function BackHeader({
  title,
  subtitle,
  onBack,
  backLabel = "Back",
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  onBack: () => void;
  backLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="s-topbar sticky top-0 z-30 px-4 pb-4 pt-[max(12px,env(safe-area-inset-top))]">
      <div className="flex min-h-11 items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="s-press -ml-1 grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-ink hover:bg-white/[0.08]"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="s-display truncate text-[26px] leading-none tracking-[0.02em]">{title}</h1>
          {subtitle ? <p className="mt-0.5 truncate text-[13px] text-ink-3">{subtitle}</p> : null}
        </div>
        {children ? <div className="flex items-center gap-1">{children}</div> : null}
      </div>
    </header>
  );
}

/** Full-height scroll shell shared by every v2 screen. Pass tabBar for tab destinations. */
export function Screen({ children, tabBar = false, className }: { children: React.ReactNode; tabBar?: boolean; className?: string }) {
  return (
    <main className="fixed inset-0 flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-contain text-ink">
      <div
        className={cn(
          "relative min-h-[100dvh] w-full max-w-md",
          tabBar ? "pb-[calc(96px+env(safe-area-inset-bottom))]" : "pb-[calc(24px+env(safe-area-inset-bottom))]",
          className,
        )}
      >
        {children}
      </div>
    </main>
  );
}

/** Empty state: icon on a soft spotlight, a display title, one optional action. */
export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Surface className={cn("s-rise s-stripes flex flex-col items-center overflow-hidden px-6 py-10 text-center", className)}>
      <span className="relative grid size-16 place-items-center">
        <span aria-hidden="true" className="s-spotlight absolute -inset-6 rounded-full" />
        <span className="s-pop relative grid size-16 place-items-center rounded-full border border-volt/25 bg-volt/[0.08] text-volt">{icon}</span>
      </span>
      <p className="s-display mt-5 text-[24px] tracking-[0.02em]">{title}</p>
      {body ? <p className="mt-1 max-w-[18rem] text-[14px] leading-relaxed text-ink-3">{body}</p> : null}
      {action ? <div className="mt-5 w-full">{action}</div> : null}
    </Surface>
  );
}

/** Round avatar with an initial fallback and an optional OVR badge. */
export function Avatar({ src, name, size = 48, ovr, className }: { src?: string | null; name: string; size?: number; ovr?: number; className?: string }) {
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      {src ? (
        <img src={src} alt="" width={size} height={size} loading="lazy" className="size-full rounded-full border border-line-strong object-cover" />
      ) : (
        <span className="grid size-full place-items-center rounded-full border border-line-strong bg-[linear-gradient(160deg,#24362B,#101912)] font-semibold text-ink-2" style={{ fontSize: size * 0.38 }}>
          {initial}
        </span>
      )}
      {typeof ovr === "number" ? (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-gold/50 bg-[linear-gradient(180deg,#2B2414,#15110A)] px-1.5 font-display text-[12px] leading-[18px] text-gold-soft tabular-nums">
          {ovr}
        </span>
      ) : null}
    </span>
  );
}

/** Small pill for facts like position or format. */
export function Tag({ children, tone = "neutral", className }: { children: React.ReactNode; tone?: "neutral" | "volt" | "gold" | "live"; className?: string }) {
  const tones = {
    neutral: "bg-white/[0.06] text-ink-2",
    volt: "bg-volt/15 text-volt",
    gold: "bg-gold/15 text-gold-soft",
    live: "bg-live/15 text-live",
  } as const;
  return <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold", tones[tone], className)}>{children}</span>;
}
