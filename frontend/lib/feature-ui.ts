/** Design v2 class presets for feature screens (weekly games, standby). Mirrors components/ui/surface. */
export const featureUI = {
  screen: "fixed inset-0 overflow-y-auto overscroll-contain bg-ground text-ink",
  panel: "rounded-3xl border border-line bg-surface",
  heading: "text-[26px] font-semibold leading-tight tracking-tight text-ink",
  sectionHeading: "text-[17px] font-semibold tracking-tight text-ink",
  label: "text-[13px] font-medium text-ink-2",
  input: "mt-1.5 h-12 w-full rounded-2xl border border-line bg-raised px-4 text-[16px] font-normal text-ink outline-none placeholder:text-ink-3 transition-colors focus:border-volt/60 focus:ring-2 focus:ring-volt/20 [color-scheme:dark]",
  primary: "s-press inline-flex h-12 w-full items-center justify-center rounded-full s-btn-volt px-4 text-[15px] font-semibold text-volt-ink disabled:opacity-50",
  secondary: "s-press inline-flex h-12 w-full items-center justify-center rounded-full border border-line-strong px-4 text-[15px] font-semibold text-ink hover:bg-white/[0.06] disabled:opacity-50",
  back: "s-press inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-white/[0.06]",
};
