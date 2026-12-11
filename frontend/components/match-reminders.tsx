"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionHeader, Surface } from "@/components/ui/surface";

type Reminder = { id: string; matchId: string; message: string; read: boolean };
type Inbox = { enabled: boolean; pushAvailable: boolean; publicKey: string; items: Reminder[] };

export function MatchReminders() {
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  async function load() {
    setError("");
    try {
      const res = await fetch("/api/reminders", { cache: "no-store" });
      if (!res.ok) throw new Error("Couldn’t load match reminders. Retry when connected.");
      setInbox(await res.json());
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t load reminders."); }
  }
  useEffect(() => {
    void load();
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistration("/").then(async reg => {
      if (reg && "pushManager" in reg) setSubscribed(Boolean(await reg.pushManager.getSubscription()));
    }).catch(() => {});
  }, []);
  async function toggle() {
    if (!inbox) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/reminders/preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !inbox.enabled }) });
      if (!res.ok) throw new Error("Couldn’t save your preference.");
      setInbox({ ...inbox, enabled: !inbox.enabled });
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t save preference."); }
    finally { setBusy(false); }
  }
  async function phoneNotifications() {
    if (!inbox) return;
    setBusy(true); setError(""); setMessage("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw new Error("Phone push isn’t available here. On iPhone, install STRYK on your Home Screen and open it there.");
      if (!subscribed && !inbox.pushAvailable) throw new Error("Phone push is not configured yet. In-app reminders still work.");
      if (!subscribed && await Notification.requestPermission() !== "granted") throw new Error("Notifications are not allowed. Change this in browser or phone settings; in-app reminders still work.");
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (subscribed && subscription) {
        const res = await fetch("/api/reminders/devices/disable", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription.toJSON()) });
        if (!res.ok) throw new Error("Couldn’t disable phone notifications. Please retry.");
        await subscription.unsubscribe();
        setSubscribed(false); setMessage("Phone notifications disabled for this device.");
      } else {
        const raw = atob(inbox.publicKey.replace(/-/g, "+").replace(/_/g, "/"));
        const key = Uint8Array.from(raw, char => char.charCodeAt(0));
        subscription = subscription || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
        const res = await fetch("/api/reminders/devices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subscription.toJSON()) });
        if (!res.ok) throw new Error("Couldn’t save this device. Please retry enabling notifications.");
        setSubscribed(true); setMessage("Phone notifications enabled on this device.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t update phone notifications."); }
    finally { setBusy(false); }
  }
  async function read(id: string) {
    try {
      const res = await fetch(`/api/reminders/${id}/read`, { method: "POST" });
      if (!res.ok) throw new Error();
      setInbox(current => current ? { ...current, items: current.items.map(item => item.id === id ? { ...item, read: true } : item) } : current);
    } catch { setError("Couldn’t mark this reminder read. Please retry."); }
  }
  async function testNotification() {
    setBusy(true); setError(""); setMessage("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) throw new Error("Enable phone notifications on this device first.");
      const res = await fetch("/api/reminders/devices/test", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: subscription.endpoint }) });
      const result = await res.json();
      if (!res.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Couldn’t send the test notification.");
      setMessage(result.message);
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t send the test notification."); }
    finally { setBusy(false); }
  }
  return <section aria-label="Match reminders">
    <SectionHeader title="Match reminders" />
    <Surface className="p-4">
      <p className="text-[14px] leading-relaxed text-ink-3">A heads-up a day and an hour before kickoff, when a game changes or is called off, and when stats are due. Only for games you host or join.</p>
      {error && <div role="alert" className="mt-3 rounded-2xl bg-live/10 px-3 py-2 text-[14px] text-live">{error}<button type="button" onClick={load} className="ml-2 min-h-11 font-semibold underline underline-offset-2">Retry</button></div>}
      {message && <p role="status" className="mt-3 text-[14px] text-volt">{message}</p>}
      {!inbox ? <p className="mt-3 text-[14px] text-ink-3">Loading reminders…</p> : <>
        <button type="button" role="switch" aria-checked={inbox.enabled} disabled={busy} onClick={toggle} className="s-press mt-3 flex min-h-12 w-full items-center justify-between rounded-2xl bg-white/[0.04] px-4 text-[15px] font-medium disabled:opacity-50">
          <span>Match reminders</span>
          <span className={`relative h-7 w-12 rounded-full transition-colors ${inbox.enabled ? "bg-volt" : "bg-white/15"}`} aria-hidden="true">
            <span className={`absolute top-1 size-5 rounded-full transition-all ${inbox.enabled ? "left-6 bg-ground" : "left-1 bg-ink-2"}`} />
          </span>
        </button>
        {inbox.enabled && <>
          <div className="mt-3 grid gap-2">
            <Button type="button" disabled={busy} onClick={phoneNotifications} variant={subscribed ? "outline" : "default"} className="w-full">{busy ? "Saving…" : subscribed ? "Turn off phone alerts" : "Turn on phone alerts"}</Button>
            {subscribed && <Button type="button" disabled={busy} onClick={testNotification} variant="outline" className="w-full">Send a test alert</Button>}
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-3">Phone alerts need your permission. On iPhone, open STRYK from your Home Screen. <Link href="/install" className="font-semibold text-volt">How to install</Link></p>
          {!inbox.pushAvailable && <p className="mt-2 text-[13px] text-gold-soft">Phone alerts aren&apos;t set up yet. In-app reminders still work.</p>}
        </>}
      </>}
    </Surface>
    {inbox && inbox.items.length > 0 && <ul className="mt-3 space-y-2">{inbox.items.map(item => <li key={item.id}>
      <Surface className="flex items-start gap-3 p-4">
        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${item.read ? "bg-white/15" : "bg-volt"}`} aria-label={item.read ? "Read" : "Unread"} />
        <div className="min-w-0 flex-1">
          <p className={`text-[15px] leading-snug ${item.read ? "text-ink-2" : "text-ink"}`}>{item.message}</p>
          <div className="mt-1 flex items-center gap-4">
            <Link onClick={() => { void read(item.id); }} href={`/matches/${item.matchId}`} className="inline-flex min-h-11 items-center text-[14px] font-semibold text-volt">Open game</Link>
            {!item.read && <button type="button" onClick={() => { void read(item.id); }} className="min-h-11 text-[14px] text-ink-3">Mark read</button>}
          </div>
        </div>
      </Surface>
    </li>)}</ul>}
  </section>;
}
