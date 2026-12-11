"use client";

import { useEffect, useState } from "react";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    const detect = () => setInstalled(mode.matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone);
    const capture = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
    };
    const complete = () => { setInstalled(true); setPrompt(null); };
    detect();
    mode.addEventListener("change", detect);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", complete);
    return () => {
      mode.removeEventListener("change", detect);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", complete);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    setBusy(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      setMessage(choice.outcome === "accepted"
        ? "Installation requested. Look for STRYK on your home screen."
        : "You can install later using your browser menu.");
      setPrompt(null);
    } catch {
      setMessage("Use your browser menu to install STRYK instead.");
    } finally { setBusy(false); }
  }

  return (
    <section className="space-y-4">
      {installed ? (
        <p role="status" className="rounded-3xl border border-volt/30 bg-volt/[0.06] p-5 text-[15px] text-ink">
          You’re already using STRYK as an app.
        </p>
      ) : (
        <>
          {prompt && (
            <button type="button" onClick={install} disabled={busy}
              className="s-press h-12 w-full rounded-full bg-volt text-[15px] font-semibold text-volt-ink disabled:opacity-50">
              {busy ? "Opening…" : "Install STRYK"}
            </button>
          )}
          <div className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="mb-3 text-[17px] font-semibold">iPhone</h2>
            <ol className="list-decimal space-y-2 pl-5 text-[15px] text-ink-2">
              <li>Open stryk.games in Safari.</li>
              <li>Tap Share, then Add to Home Screen. You may need to scroll.</li>
              <li>Leave Open as Web App on if you see it, then tap Add.</li>
            </ol>
          </div>
          <div className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="mb-3 text-[17px] font-semibold">Android</h2>
            <ol className="list-decimal space-y-2 pl-5 text-[15px] text-ink-2">
              <li>Open stryk.games in Chrome.</li>
              <li>Tap Install STRYK above, or open Chrome’s ⋮ menu.</li>
              <li>Choose Install app or Add to Home screen.</li>
            </ol>
          </div>
        </>
      )}
      {message && <p role="status" className="text-[14px] text-ink">{message}</p>}
      <p className="text-[13px] leading-relaxed text-ink-3">
        Your account stays the same. Sign in if asked. Games and profile changes need an internet connection.
      </p>
    </section>
  );
}
