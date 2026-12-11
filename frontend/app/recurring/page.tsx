"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarClock, ChevronRight, Loader2, Repeat } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { BackHeader, EmptyState, Screen, SectionHeader, Surface, Tag, fieldClass, labelClass } from "@/components/ui/surface";
import { useBack } from "@/lib/use-back";
import { cn } from "@/lib/utils";

type Occurrence = { id: string; week: number; date: string; status: string; players: number; maxPlayers: number; joined: boolean };
type Schedule = { id: string; title: string; location: string; timezone: string; active: boolean; isHost: boolean; occurrences: Occurrence[] };

const FORMATS = ["3v3", "5v5", "6v6", "7v7", "11v11"];

export default function RecurringGamesPage() {
  const back = useBack("/matches");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [requestKey, setRequestKey] = useState("");
  const [stopping, setStopping] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/recurring", { cache: "no-store" });
      if (!response.ok) throw new Error("Couldn’t load your weekly games. Please retry.");
      setSchedules(await response.json());
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t load games."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setRequestKey(crypto.randomUUID());
    void load();
  }, []);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/recurring", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: fields.get("title"), location: fields.get("location"),
          turf: fields.get("turf"), format: fields.get("format"), firstLocal: fields.get("firstLocal"),
          timezone, weeks: Number(fields.get("weeks")), requestKey }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Check your schedule details and try again.");
      setSchedules(current => [data, ...current.filter(s => s.id !== data.id)]);
      setRequestKey(crypto.randomUUID());
      form.reset();
      setFormOpen(false);
      toast.success("Weekly games created");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t create schedule."); }
    finally { setBusy(false); }
  }

  async function stop(id: string) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/recurring/${id}/stop`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn’t stop schedule.");
      setSchedules(current => current.map(s => s.id === id ? data : s));
      setStopping(null);
      toast.success("Future games cancelled");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t stop schedule."); }
    finally { setBusy(false); }
  }

  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (!loading && schedules.length === 0 && !error) setFormOpen(true);
  }, [loading, schedules.length, error]);

  const inputClass = cn(fieldClass, "mt-1.5");

  return (
    <Screen>
      <BackHeader title="Weekly games" subtitle="Same time, same place, a fresh roster each week" onBack={back} />

      <div className="space-y-6 px-4 pt-1">
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-live/10 p-4 text-[14px] text-live">
            <span>{error}</span>
            <button onClick={load} className="min-h-11 shrink-0 font-semibold text-ink">Try again</button>
          </div>
        )}

        <section aria-labelledby="my-schedules">
          <h2 id="my-schedules" className="sr-only">Your schedules</h2>
          {loading ? (
            <div className="grid place-items-center py-16 text-ink-3" role="status">
              <Loader2 className="animate-spin" size={26} aria-label="Loading weekly games" />
            </div>
          ) : schedules.length === 0 ? (
            !error && (
              <EmptyState
                icon={<Repeat size={24} />}
                title="No weekly games yet"
                body="Set one up below and STRYK makes a new game for every week, with its own roster."
              />
            )
          ) : (
            <ul className="space-y-4">
              {schedules.map((schedule, i) => (
                <li key={schedule.id} className="s-rise" style={{ "--i": Math.min(i, 6) } as React.CSSProperties}>
                  <Surface className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-[17px] font-semibold">{schedule.title}</h3>
                        <p className="mt-0.5 break-words text-[13px] text-ink-3">{schedule.location}</p>
                      </div>
                      {schedule.active ? (schedule.isHost ? <Tag tone="volt">Host</Tag> : null) : <Tag tone="live">Stopped</Tag>}
                    </div>

                    <ul className="mt-4 space-y-2">
                      {schedule.occurrences.map((game) => {
                        const cancelled = game.status === "cancelled";
                        return (
                          <li key={game.id}>
                            <Link
                              href={`/matches/${game.id}`}
                              className={cn("s-press flex min-h-16 items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5 hover:bg-white/[0.07]", cancelled && "opacity-60")}
                            >
                              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-center leading-none">
                                <span className="font-display text-[18px] tabular-nums">{game.week}</span>
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-semibold">
                                  {new Date(game.date).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone: schedule.timezone })}
                                  {" · "}
                                  {new Date(game.date).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZone: schedule.timezone })}
                                </span>
                                <span className="block text-[13px] tabular-nums text-ink-3">
                                  {cancelled ? "Cancelled" : `${game.players}/${game.maxPlayers} players`}
                                </span>
                              </span>
                              {game.joined && !cancelled ? <Tag tone="volt">You’re in</Tag> : null}
                              <ChevronRight size={18} className="shrink-0 text-ink-3" aria-hidden="true" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    {schedule.isHost && schedule.active && (
                      stopping === schedule.id ? (
                        <div className="mt-4 rounded-2xl border border-line-strong p-4">
                          <p className="text-[14px] text-ink-2">Cancel every future game in this schedule? Games already played and their results stay saved.</p>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <Button variant="outline" disabled={busy} onClick={() => setStopping(null)}>Keep it</Button>
                            <button
                              disabled={busy}
                              onClick={() => stop(schedule.id)}
                              className="s-press h-11 rounded-full bg-live text-[15px] font-semibold text-ground disabled:opacity-50"
                            >
                              {busy ? "Stopping…" : "Stop games"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button onClick={() => setStopping(schedule.id)} className="mt-3 min-h-11 text-[14px] font-medium text-ink-3 hover:text-live">
                          Stop future games
                        </button>
                      )
                    )}
                  </Surface>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionHeader
            title="New weekly game"
            action={schedules.length > 0 ? (
              <button onClick={() => setFormOpen((v) => !v)} className="min-h-11 text-[14px] font-semibold text-volt" aria-expanded={formOpen}>
                {formOpen ? "Hide" : "Set one up"}
              </button>
            ) : undefined}
          />
          {formOpen && (
            <Surface className="s-rise p-5">
              <p className="flex items-start gap-2 text-[14px] text-ink-2">
                <CalendarClock size={18} className="mt-0.5 shrink-0 text-ink-3" />
                Makes 2 to 12 public games, one a week at the same local time. You join each one as host.
              </p>
              <form onSubmit={create} className="mt-5 space-y-4">
                <label className={cn(labelClass, "block")}>Game name<input name="title" required maxLength={100} className={inputClass} placeholder="Sunday squad" /></label>
                <label className={cn(labelClass, "block")}>Location<input name="location" required maxLength={200} className={inputClass} placeholder="Turf or ground address" /></label>
                <label className={cn(labelClass, "block")}>Turf name <span className="font-normal text-ink-3">(optional)</span><input name="turf" maxLength={100} className={inputClass} /></label>
                <label className={cn(labelClass, "block")}>First kickoff<input name="firstLocal" type="datetime-local" required className={inputClass} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={cn(labelClass, "block")}>Format
                    <select name="format" defaultValue="5v5" className={inputClass}>{FORMATS.map((format) => <option key={format}>{format}</option>)}</select>
                  </label>
                  <label className={cn(labelClass, "block")}>Weeks
                    <select name="weeks" defaultValue="4" className={inputClass}>{Array.from({ length: 11 }, (_, i) => i + 2).map((n) => <option key={n}>{n}</option>)}</select>
                  </label>
                </div>
                <label className={cn(labelClass, "block")}>Time zone
                  <input value={timezone} onChange={(e) => setTimezone(e.target.value)} required className={inputClass} />
                  <span className="mt-1 block text-[12px] font-normal text-ink-3">Filled in from your phone. Every game uses this local time.</span>
                </label>
                <Button type="submit" size="lg" disabled={busy || !requestKey} className="w-full">
                  {busy ? <><Loader2 className="animate-spin" /> Saving</> : "Create weekly games"}
                </Button>
              </form>
            </Surface>
          )}
        </section>
      </div>
    </Screen>
  );
}
