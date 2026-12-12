import { useId } from "react";
import { cn } from "@/lib/utils";

const CENTRE = "M12.00 8.30 15.52 10.86 14.17 14.99 9.83 14.99 8.48 10.86Z";
const RIM = "M12.00 4.80 8.58 2.31 9.88 -1.71 14.12 -1.71 15.42 2.31Z M18.85 9.78 20.16 5.75 24.39 5.75 25.70 9.78 22.27 12.26Z M16.23 17.82 20.46 17.82 21.77 21.85 18.35 24.34 14.92 21.85Z M7.77 17.82 9.08 21.85 5.65 24.34 2.23 21.85 3.54 17.82Z M5.15 9.78 1.73 12.26 -1.70 9.78 -0.39 5.75 3.84 5.75Z";
const SEAMS = "M12.00 8.30L12.00 4.70 M15.52 10.86L18.94 9.74 M14.17 14.99L16.29 17.91 M9.83 14.99L7.71 17.91 M8.48 10.86L5.06 9.74";

/** A drawn football: centre panel, seams and rim panels, inherits currentColor. */
export function BallIcon({ size = 24, className, strokeWidth = 1.8 }: { size?: number; className?: string; strokeWidth?: number }) {
  const clip = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" className={className} aria-hidden="true">
      <defs>
        <clipPath id={clip}><circle cx="12" cy="12" r="10" /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`} fill="currentColor" stroke="none">
        <path d={CENTRE} />
        <path d={RIM} />
      </g>
      <path d={SEAMS} strokeWidth={strokeWidth * 0.75} />
      <circle cx="12" cy="12" r="10" />
    </svg>
  );
}

/** Loading state: a ball bouncing on its shadow. Static under reduced motion. */
export function BallLoader({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-label={label} className={cn("flex flex-col items-center", className)}>
      <span className="s-ball-bounce text-volt">
        <BallIcon size={34} strokeWidth={1.6} />
      </span>
      <span className="s-ball-shadow mt-1 h-1.5 w-8 rounded-full bg-black/70 blur-[2px]" />
    </div>
  );
}
