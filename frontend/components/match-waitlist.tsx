"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { featureUI } from "@/lib/feature-ui";

type Queue = { count: number; position: number | null; active: boolean; joined: boolean;
  full: boolean; standbys: { username: string; position: string | null }[] };

export function MatchWaitlist({ matchId, privateGame, revision, onRosterChange }: {
  matchId: string; privateGame: boolean; revision: string; onRosterChange: () => void;
}) {
  const [queue, setQueue] = useState<Queue | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const lastJoined = useRef<boolean | null>(null);
  const loading = useRef(false);
  const load = useCallback(async () => {
    // Slow connections must not accumulate overlapping polling requests.
    if (loading.current) return;
    loading.current = true;
    try {
      const response = await fetch(`/api/matches/${matchId}/waitlist`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error("Couldn’t load standby. Please retry when connected.");
      const state: Queue = await response.json();
      if (lastJoined.current !== null && state.joined !== lastJoined.current) {
        onRosterChange();
        if (state.joined) setNotice("A spot opened. You’re now in the game—check the roster below.");
      }
      lastJoined.current = state.joined;
      setQueue(state); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t load standby."); }
    finally { loading.current = false; }
  }, [matchId, onRosterChange]);
  useEffect(() => {
    lastJoined.current = null; setQueue(null);
    setPassword(""); setConsent(false); setNotice("");
  }, [matchId]);
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden && navigator.onLine) void load(); }, 15000);
    return () => window.clearInterval(timer);
  }, [load, revision]);
  async function change(join: boolean) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/matches/${matchId}/waitlist`, {
        method: join ? "POST" : "DELETE", headers: { "Content-Type": "application/json" },
        ...(join ? { body: JSON.stringify({ password: password || null }) } : {}),
      });
      const state = await response.json();
      if (!response.ok) throw new Error(typeof state.detail === "string" ? state.detail : "Couldn’t update standby.");
      setQueue(state); setPassword(""); setConsent(false);
      setNotice(join ? "You’re on standby, not in the active roster yet." : "You left standby.");
      onRosterChange();
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t update standby."); }
    finally { setBusy(false); }
  }
  return <section aria-label="Standby list" className={`${featureUI.panel} mb-4 shrink-0 p-5`}>
    <div className="flex items-baseline justify-between gap-3">
      <h2 className={featureUI.sectionHeading}>Standby</h2>
      {queue && <span className="text-[13px] tabular-nums text-ink-3">{queue.count} waiting</span>}
    </div>
    <p className="mt-0.5 text-[13px] text-ink-3">First come, first in when a spot opens.</p>
    {error && <div role="alert" className="mt-3 rounded-2xl bg-live/10 p-3 text-[14px] text-live">{error}<button onClick={() => { void load(); }} className="mt-1 block min-h-11 font-semibold text-ink">Try again</button></div>}
    {notice && <p role="status" className="mt-3 rounded-2xl bg-volt/10 p-3 text-[14px] text-ink">{notice}</p>}
    {!queue ? <p className="mt-3 text-[14px] text-ink-3">Loading standby…</p> : <>
      {queue.joined ? <p className="mt-3 text-[14px] text-ink-2">You’re in the game. If someone drops out before kickoff, the first standby player takes their spot.</p>
        : queue.position ? <>
          <p className="mt-3 text-[15px] font-semibold">You’re number {queue.position} in line</p>
          <p className="mt-1 text-[14px] text-ink-2">{queue.active ? "You’ll join automatically if a spot opens before kickoff. Leave standby if you can’t play." : "Standby has closed, so you weren’t added to this game."}</p>
          <button disabled={busy} onClick={() => { void change(false); }} className={`${featureUI.secondary} mt-4`}>Leave standby</button>
        </> : !queue.active ? <p className="mt-3 text-[14px] text-ink-2">Standby closes at kickoff, when the host starts the game, or if it’s cancelled.</p>
          : !queue.full ? <p className="mt-3 text-[14px] text-ink-2">There’s still a spot open, so you can join the game directly.</p> : <>
            <p className="mt-3 text-[14px] text-ink-2">The game is full. Join standby to take the next spot that opens. Standby players don’t count toward the roster or stats.</p>
            {privateGame && <label className={`${featureUI.label} mt-4 block`}>Game password <span className="font-normal text-ink-3">(skip if you were invited)</span><input type="password" autoComplete="off" value={password} onChange={e => setPassword(e.target.value)} className={featureUI.input} /></label>}
            <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 text-[14px] text-ink-2"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="size-5 shrink-0 accent-[#D4F829]" />I’m free and happy to join automatically if a spot opens before kickoff.</label>
            <button disabled={busy || !consent} onClick={() => { void change(true); }} className={`${featureUI.primary} mt-3`}>{busy ? "Saving…" : "Join standby"}</button>
          </>}
      {queue.standbys.length > 0 && <ol aria-label="Standby players" className="mt-4 space-y-2">{queue.standbys.map((person, index) => <li key={`${person.username}-${index}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5 text-[14px]"><span className="grid size-7 place-items-center rounded-full bg-white/[0.08] text-[12px] font-semibold tabular-nums text-ink-2">{index + 1}</span><span className="min-w-0 flex-1 truncate">@{person.username}</span>{person.position && <span className="text-[13px] text-ink-3">{person.position}</span>}</li>)}</ol>}
    </>}
  </section>;
}
