import * as React from "react";
import { cn } from "@/lib/utils";

/** The one card container: flat raised panel, hairline border, 24px radius. */
export function Surface({ className, tone = "surface", ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: "surface" | "raised" }) {
  return (
    <div
      className={cn("rounded-3xl border border-line", tone === "raised" ? "bg-raised" : "bg-surface", className)}
      {...props}
    />
  );
}

/** Section title row with an optional trailing link or action. */
export function SectionHeader({ title, count, action }: { title: string; count?: number; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-tight text-ink">
        {title}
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
      <div className="font-display text-[28px] leading-none text-ink tabular-nums">{value}</div>
      <div className="mt-1 text-[11px] font-medium text-ink-3">{label}</div>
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
        selected ? "bg-ink text-ground" : "bg-white/[0.06] text-ink-2 hover:bg-white/[0.1]",
        className,
      )}
      {...props}
    />
  );
}

/** Text inputs: 16px so iOS never zooms, volt focus ring. */
export const fieldClass =
  "h-12 w-full rounded-2xl border border-line bg-raised px-4 text-[16px] text-ink placeholder:text-ink-3 outline-none transition-colors focus:border-volt/60 focus:ring-2 focus:ring-volt/20 [color-scheme:dark]";
export const labelClass = "mb-1.5 block text-[13px] font-medium text-ink-2";

/** Screen title row used by tab destinations (Play, Ranks, Profile). */
export function ScreenTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{title}</h1>
      {children ? <div className="flex items-center gap-1">{children}</div> : null}
    </div>
  );
}
