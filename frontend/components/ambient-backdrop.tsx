"use client";

import { usePathname } from "next/navigation";

/** Which section a path belongs to; each section has its own light and accent. */
function sceneFor(path: string) {
  if (path.startsWith("/home")) return "home";
  if (/^\/(matches|lobbies|recurring|team|submit|verify)/.test(path)) return "play";
  if (path.startsWith("/leaderboards")) return "ranks";
  if (/^\/(settings|player|card|history|notifications|invites|search)/.test(path)) return "profile";
  return "default";
}

/**
 * The STRYK backdrop: a near-black base lit by two soft lights whose colour
 * follows the section, plus a faint centre circle. Pure CSS gradients, so it
 * costs no image download, and the colours cross-fade between sections.
 */
export function AmbientBackdrop() {
  const scene = sceneFor(usePathname() || "/");
  return (
    <div aria-hidden="true" className="s-backdrop" data-scene={scene}>
      <span className="s-backdrop__mark" />
    </div>
  );
}
