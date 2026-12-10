/**
 * STRYK is a phone-first installable app. Desktop browsers get a "scan to
 * open on your phone" screen instead of the app.
 *
 * One rule, used twice: by the inline <head> script (before first paint, so
 * desktop never flashes the app) and by the client gate (so it stays in sync
 * on resize, input-device changes and client navigation).
 */

export const DESKTOP_ATTR = "data-stryk-desktop";

/** Primary input is a mouse/trackpad that can hover. */
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
/** Any touchscreen present: tablets, iPads with a trackpad, touch laptops. */
export const TOUCH_QUERY = "(any-pointer: coarse)";
/** Smallest screen/viewport (CSS px) treated as a desktop display. */
export const DESKTOP_MIN_WIDTH = 900;

/** Public pages that must render normally on desktop (link previews, invites). */
export const DESKTOP_EXEMPT_PREFIXES = ["/share/"];

export function isDesktopDevice(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return (
    window.matchMedia(FINE_POINTER_QUERY).matches &&
    !window.matchMedia(TOUCH_QUERY).matches &&
    Math.max(window.screen?.width ?? 0, window.innerWidth) >= DESKTOP_MIN_WIDTH
  );
}

export function isDesktopExempt(pathname: string): boolean {
  return DESKTOP_EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/** Same rule as isDesktopDevice + isDesktopExempt, as a parse-time script. */
export const DESKTOP_GATE_SCRIPT = `(function(){try{var w=window,m=function(q){return w.matchMedia(q).matches},p=w.location.pathname;if(m(${JSON.stringify(
  FINE_POINTER_QUERY,
)})&&!m(${JSON.stringify(TOUCH_QUERY)})&&Math.max(w.screen.width||0,w.innerWidth)>=${DESKTOP_MIN_WIDTH}&&!${JSON.stringify(
  DESKTOP_EXEMPT_PREFIXES,
)}.some(function(x){return p.indexOf(x)===0}))document.documentElement.setAttribute(${JSON.stringify(DESKTOP_ATTR)},"")}catch(e){}})()`;
