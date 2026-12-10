import Link from "next/link";
import { Trophy } from "lucide-react";
import { Surface, Tag } from "@/components/ui/surface";
import { OUTCOME, formatDate, scoreLine, statTags, type MatchHistoryEntry, type MatchStat } from "@/lib/match-history";
import { cn } from "@/lib/utils";

/** One game in a match history list: result, title, score and what the player did. */
export function HistoryRow({ match: m, trailing, linkToMatch = true }: { match: MatchHistoryEntry; trailing?: React.ReactNode; linkToMatch?: boolean }) {
  const o = OUTCOME[m.outcome] ?? OUTCOME.Unknown;
  const score = scoreLine(m);
  const tags = statTags(m.stats || ({} as MatchStat));
  const heading = (
    <>
      <p className="truncate text-[16px] font-semibold leading-snug">{m.title}</p>
      <p className="mt-0.5 truncate text-[13px] text-ink-3">
        {[formatDate(m.matchDate), m.format, m.team ? `Team ${m.team}` : null].filter(Boolean).join(" · ")}
      </p>
    </>
  );

  return (
    <Surface className="p-4">
      <div className="flex items-start gap-3">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl font-display text-[22px] leading-none", o.cls)} aria-label={m.outcome}>
          {o.letter}
        </span>
        {linkToMatch ? (
          <Link href={`/matches/${m.matchId}`} className="min-w-0 flex-1">{heading}</Link>
        ) : (
          <div className="min-w-0 flex-1">{heading}</div>
        )}
        <div className="flex shrink-0 items-start gap-1">
          {score && <span className="pt-1 font-display text-[24px] leading-none tabular-nums">{score}</span>}
          {trailing}
        </div>
      </div>

      {(tags.length > 0 || m.stats?.motm || m.xpGained > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-14">
          {m.stats?.motm && <Tag tone="gold"><Trophy size={12} className="mr-1" />Player of the match</Tag>}
          {tags.map((t) => <Tag key={t}>{t}</Tag>)}
          {m.xpGained > 0 && <Tag tone="volt">+{m.xpGained} XP</Tag>}
        </div>
      )}
    </Surface>
  );
}
