"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up to a number once, like a scoreboard settling. Tabular, no layout shift. */
export function CountUp({ value, duration = 900, className }: { value: number; duration?: number; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced() || !Number.isFinite(value) || value <= 0) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      el.textContent = String(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span ref={ref} className={cn("tabular-nums", className)}>{value}</span>;
}

/**
 * Tilts its child toward the finger (or cursor) with a moving glare, then
 * settles back. Writes CSS variables on one element; React never re-renders.
 */
export function TiltCard({ children, className, max = 12 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef(0);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduced()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(-y * max).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(x * max).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--go", "1");
    });
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--go", "0");
  };
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerUp={leave}
      onPointerCancel={leave}
      className={cn("relative [transform-style:preserve-3d]", className)}
      style={{ transform: "perspective(700px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))", transition: "transform 260ms cubic-bezier(0.16,1,0.3,1)" }}
    >
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[10%] mix-blend-overlay"
        style={{ opacity: "var(--go,0)", transition: "opacity 260ms", background: "radial-gradient(circle at var(--gx,50%) var(--gy,30%), rgba(255,255,255,0.55), transparent 55%)" }}
      />
    </div>
  );
}

/** Ticks a countdown to kickoff every second, as HH:MM:SS, while under a day out. */
export function KickoffClock({ iso, className }: { iso: string; className?: string }) {
  const target = React.useMemo(() => new Date(iso).getTime(), [iso]);
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  if (now === null) return <span className={cn("tabular-nums", className)}>--:--:--</span>;
  const ms = Math.max(0, target - now);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return <span className={cn("tabular-nums", className)}>{pad(h)}:{pad(m)}:{pad(s)}</span>;
}
