"use client";

import { Check, Loader2, X } from "lucide-react";
import { Surface } from "@/components/ui/surface";

/** One inbox row that needs an answer: who, what, when, and Accept / Decline. */
export function RequestCard({
  icon,
  who,
  action,
  meta,
  busy,
  disabled,
  acceptLabel = "Accept",
  onAccept,
  onDecline,
  style,
}: {
  icon: React.ReactNode;
  who: string;
  action: string;
  meta: string;
  busy?: boolean;
  disabled?: boolean;
  acceptLabel?: string;
  onAccept: () => void;
  onDecline: () => void;
  style?: React.CSSProperties;
}) {
  return (
    <Surface className="s-rise p-4" style={style}>
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[0.06] text-ink">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-snug text-ink-2">
            <span className="font-semibold text-ink">{who}</span> {action}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-ink-3">{meta}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onDecline}
          disabled={disabled}
          className="s-press flex h-11 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-white/[0.04] text-[14px] font-semibold text-ink-2 hover:bg-white/[0.08] disabled:opacity-50"
        >
          <X size={16} /> Decline
        </button>
        <button
          type="button"
          onClick={onAccept}
          disabled={disabled}
          className="s-press flex h-11 items-center justify-center gap-1.5 rounded-full bg-volt text-[14px] font-bold text-volt-ink hover:brightness-105 disabled:opacity-50"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} strokeWidth={2.5} />} {acceptLabel}
        </button>
      </div>
    </Surface>
  );
}

/** "5m ago" style relative time. */
export function timeAgo(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
