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
