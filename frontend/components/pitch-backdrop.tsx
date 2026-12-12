/**
 * The STRYK night-pitch backdrop: floodlight beams, a mowed pitch in
 * perspective with its markings, drifting light motes and a vignette.
 * Pure CSS and one inline SVG (about 2 KB), so it is sharp on any screen
 * and costs no image download. Loops animate only opacity and transform.
 */
export function PitchBackdrop() {
  return (
    <div aria-hidden="true" className="s-backdrop">
      <div className="s-backdrop__beam s-backdrop__beam--l" />
      <div className="s-backdrop__beam s-backdrop__beam--r" />
      <span className="s-backdrop__lamp" style={{ left: "6%" }} />
      <span className="s-backdrop__lamp" style={{ right: "6%" }} />
      <div className="s-backdrop__pitch">
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none" stroke="rgba(235,255,240,0.16)" strokeWidth="3">
          <rect x="40" y="40" width="920" height="540" />
          <line x1="40" y1="300" x2="960" y2="300" />
          <circle cx="500" cy="300" r="92" />
          <circle cx="500" cy="300" r="5" fill="rgba(235,255,240,0.22)" />
          <rect x="300" y="40" width="400" height="120" />
          <rect x="400" y="40" width="200" height="46" />
          <path d="M420 160 A92 92 0 0 0 580 160" />
          <rect x="300" y="460" width="400" height="120" />
          <rect x="400" y="534" width="200" height="46" />
          <path d="M420 460 A92 92 0 0 1 580 460" />
        </svg>
      </div>
      <div className="s-backdrop__motes" />
      <div className="s-backdrop__vignette" />
    </div>
  );
}
