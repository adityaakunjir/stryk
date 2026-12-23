"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Scene = "landing" | "home" | "play" | "ranks" | "profile" | "default";

/** Which section a path belongs to; each section has its own light and picture. */
function sceneFor(path: string): Scene {
  if (path === "/") return "landing";
  if (path.startsWith("/home")) return "home";
  if (/^\/(matches|lobbies|recurring|team|submit|verify)/.test(path)) return "play";
  if (path.startsWith("/leaderboards")) return "ranks";
  if (/^\/(settings|player|card|history|notifications|invites|search)/.test(path)) return "profile";
  return "default";
}

/** One picture per section. Sections without one keep the plain lit backdrop. */
const PICTURES: Partial<Record<Scene, string>> = {
  landing: "/bg/landing_hero",
  home: "/bg/home_bg",
  play: "/bg/play_bg",
  ranks: "/bg/ranks_bg",
  profile: "/bg/profile_bg",
};
const SCENES = Object.keys(PICTURES) as Scene[];

type Conn = { connection?: { saveData?: boolean } };

/** Small screens and data-saver get the 720px copy; everyone else the 1080px one. */
function pictureUrl(base: string) {
  const saveData = Boolean((navigator as Navigator & Conn).connection?.saveData);
  const small = saveData || window.screen.width * window.devicePixelRatio < 800;
  return `${base}${small ? ".sm" : ""}.webp`;
}

/** No looping video for reduced motion or data-saver. */
function quietMode() {
  const saveData = Boolean((navigator as Navigator & Conn).connection?.saveData);
  return saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The STRYK backdrop: a near-black base lit by soft light, with a photographic
 * scene per section that fades in once downloaded (first paint never waits
 * for it), drifts slowly and catches a floodlight sweep now and then. The
 * landing page also plays a short muted loop when motion and data allow.
 * Every animation moves only transform or opacity and stops for reduced motion.
 */
export function AmbientBackdrop() {
  const scene = sceneFor(usePathname() || "/");
  const [loaded, setLoaded] = useState<Partial<Record<Scene, string>>>({});
  const [playLoop, setPlayLoop] = useState(false);
  const [loopShowing, setLoopShowing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Download the current section's picture after first paint, then fade it in.
  useEffect(() => {
    const base = PICTURES[scene];
    if (!base || loaded[scene]) return;
    let cancelled = false;
    const url = pictureUrl(base);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    img
      .decode()
      .catch(() => undefined)
      .then(() => {
        if (!cancelled && img.naturalWidth > 0) setLoaded((prev) => ({ ...prev, [scene]: url }));
      });
    return () => {
      cancelled = true;
    };
  }, [scene, loaded]);

  // The landing loop only starts loading once the still is on screen.
  useEffect(() => {
    if (scene === "landing" && loaded.landing && !quietMode()) setPlayLoop(true);
  }, [scene, loaded.landing]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (scene === "landing") v.play().catch(() => undefined);
    else v.pause();
  }, [scene, playLoop]);

  return (
    <div aria-hidden="true" className="s-backdrop" data-scene={scene}>
      {SCENES.map((s) =>
        loaded[s] ? (
          <div key={s} className="s-backdrop__scene" data-on={s === scene ? "" : undefined}>
            <div className="s-backdrop__photo" style={{ backgroundImage: `url(${loaded[s]})` }} />
            {s === "landing" && playLoop ? (
              <video
                ref={videoRef}
                className="s-backdrop__loop"
                data-on={loopShowing ? "" : undefined}
                src="/bg/landing_loop.webm"
                muted
                loop
                playsInline
                autoPlay
                preload="auto"
                disablePictureInPicture
                onPlaying={() => setLoopShowing(true)}
              />
            ) : null}
          </div>
        ) : null,
      )}
      <span className="s-backdrop__sweep" />
      <span className="s-backdrop__scrim" />
      <span className="s-backdrop__mark" />
    </div>
  );
}
