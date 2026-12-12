import { cn } from "@/lib/utils";
import { cardNameSize } from "@/lib/card-name";

type Stat = { label: string; value: number };

const CARD_MASK = {
  WebkitMaskImage: "url('/player_card.mobile.webp')",
  WebkitMaskSize: "contain",
  WebkitMaskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
  maskImage: "url('/player_card.mobile.webp')",
  maskSize: "contain",
  maskRepeat: "no-repeat",
  maskPosition: "center",
} as const;

const FADE_MASK = {
  WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 50%, transparent 66%)",
  maskImage: "linear-gradient(to bottom, black 0%, black 50%, transparent 66%)",
} as const;

/**
 * The gold STRYK player card at any width. All type is sized in container
 * units (cqw), so the same art works as a small tile or full screen.
 * Static: one optional foil pass, no perpetual animation.
 */
export function PlayerCardArt({
  name,
  rating,
  position,
  playStyle,
  avatar,
  stats,
  foil = true,
  className,
}: {
  name: string;
  rating: number;
  position: string;
  playStyle: string;
  avatar?: string;
  stats: Stat[];
  foil?: boolean | "loop";
  className?: string;
}) {
  const value = (label: string) => stats.find((s) => s.label === label)?.value ?? 50;
  const rows = [["PAC", "SHO", "PAS"], ["DRI", "DEF", "PHY"]];
  return (
    <div className={cn("@container relative w-full", className)} style={{ aspectRatio: "1417 / 1878" }}>
      <img src="/player_card.mobile.webp" alt="" className="absolute inset-0 h-full w-full object-contain" />

      {avatar ? (
        <div className="absolute inset-0" style={FADE_MASK}>
          <div className="absolute inset-0 translate-y-px scale-[0.99]" style={CARD_MASK}>
            <img src={avatar} alt="" className="absolute left-0 top-0 h-[66%] w-full object-cover object-top" />
          </div>
        </div>
      ) : null}

      <img src="/player_card_frame.webp" alt="" className="absolute inset-0 h-full w-full translate-y-px object-contain" />

      {foil ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" style={CARD_MASK} aria-hidden="true">
          <div className={`${foil === "loop" ? "s-foil-loop" : "s-foil"} absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(100deg,transparent_0%,rgba(255,236,190,0.45)_50%,transparent_100%)]`} />
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-[5%] top-[10%] h-[35%] w-[30%] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.5)_0%,rgba(0,0,0,0)_70%)]" />
        <div className="absolute left-[13%] top-[15%] flex flex-col items-center">
          <div className="font-display text-[17cqw] font-bold leading-[0.85] tracking-tight text-[#F4E3B5] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{rating}</div>
          <div className="mt-[0.5cqw] font-display text-[7cqw] font-semibold leading-none tracking-[0.1em] text-[#D8C18E] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{position}</div>
        </div>
        <div className="absolute inset-x-[20%] bottom-[38%] top-[61.4%] flex items-center justify-center">
          <div className="truncate font-display font-bold uppercase leading-none tracking-widest text-[#2A1B0A]" style={{ fontSize: `${cardNameSize(name)}cqw` }}>{name}</div>
        </div>
        <div className="absolute inset-x-0 top-[65.8%] flex justify-center">
          <div className="font-display text-[4cqw] font-bold uppercase tracking-[0.2em] text-[#C89B3C]">{playStyle}</div>
        </div>
        <div className="absolute inset-x-[12%] top-[75%] flex flex-col gap-[2cqw]">
          {rows.map((row) => (
            <div key={row[0]} className="flex justify-between px-[1cqw]">
              {row.map((label) => (
                <div key={label} className="flex w-[32%] items-baseline justify-center gap-[1.2cqw]">
                  <span className="font-display text-[7cqw] font-bold leading-none text-[#E8D196]">{value(label)}</span>
                  <span className="font-display text-[4.4cqw] leading-none text-[#E8D196]/80">{label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
