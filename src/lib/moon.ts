// The moon's phase for the night sky on the rest screen. The phase is the same everywhere on Earth, so no location
// is needed; only which side is lit depends on the hemisphere, and Kalandka draws the northern view (Hungary).

/** Average length of a lunar cycle, new moon to new moon, in days. */
export const SYNODIC_DAYS = 29.530588853;
/** A known new moon: 6 January 2000, 18:14 UTC. */
const NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);
const DAY_MS = 86_400_000;

export interface MoonPhase {
  /** Where in the cycle: 0 new moon, 0.5 full moon, towards 1 new again. */
  cycle: number;
  /** Share of the disc that is lit, 0 … 1. */
  lit: number;
  /** Growing (lit on the right, seen from the north) or shrinking (lit on the left). */
  waxing: boolean;
}

/** Accurate to within about a day, which is plenty for a picture. */
export function moonPhase(now = new Date()): MoonPhase {
  const days = (now.getTime() - NEW_MOON_MS) / DAY_MS;
  const cycle = (((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS) / SYNODIC_DAYS;
  return { cycle, lit: (1 - Math.cos(2 * Math.PI * cycle)) / 2, waxing: cycle < 0.5 };
}

/**
 * SVG path of the lit part of a moon disc at (cx, cy) with radius r: the outer edge on the lit side, then the
 * terminator, a half ellipse back to the top. Empty near new moon, when nothing is lit.
 */
export function litPath(phase: MoonPhase, cx: number, cy: number, r: number): string {
  if (phase.lit < 0.01) return '';
  const c = Math.cos(2 * Math.PI * phase.cycle);
  const rx = Math.abs(c) * r;
  const limb = phase.waxing ? 1 : 0;
  const terminator = c > 0 === phase.waxing ? 0 : 1;
  const top = `${cx} ${cy - r}`;
  const bottom = `${cx} ${cy + r}`;
  return `M${top} A${r} ${r} 0 0 ${limb} ${bottom} A${rx.toFixed(2)} ${r} 0 0 ${terminator} ${top} Z`;
}
