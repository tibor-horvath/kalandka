import { rng } from '../../../lib/rng';
import { BOARD_H, BOARD_W } from './road';
import { p, type Pt } from './track';

// Gyöngyfűzés: thread beads onto a string in the order on the pattern card, by carrying each one to the needle's tip
// and letting go there. The beads get smaller, the tip's landing ring narrower and the tray fuller level by level:
// a careful hand matters more than a quick eye. A bead let go off the tip, or out of turn, goes back to the tray.

export const BEAD_COLORS = {
  red: { fill: '#E5484D', name: 'piros' },
  yellow: { fill: '#FFC93C', name: 'sárga' },
  blue: { fill: '#2E86DE', name: 'kék' },
  green: { fill: '#3D8F3F', name: 'zöld' },
  pink: { fill: '#F59AB0', name: 'rózsaszín' },
  purple: { fill: '#7A4FB5', name: 'lila' }
} as const;

export type BeadColor = keyof typeof BEAD_COLORS;
const COLORS = Object.keys(BEAD_COLORS) as BeadColor[];

export interface BeadsLevel {
  name: string;
  /** Beads to thread. */
  count: number;
  /** A bead's radius, and the landing ring's at the needle's tip. */
  bead: number;
  target: number;
  /** Beads in the tray that are not on the card. */
  extra: number;
  /** The card repeats a short pattern (two or three colours over and over). */
  repeat?: boolean;
}

export const BEADS_LEVELS: BeadsLevel[] = [
  { name: 'Nagy gyöngyök, három', count: 3, bead: 44, target: 74, extra: 0 },
  { name: 'Nagy gyöngyök, öt', count: 5, bead: 40, target: 60, extra: 1 },
  { name: 'Kisebb gyöngyök', count: 5, bead: 32, target: 46, extra: 2 },
  { name: 'Apró gyöngyök', count: 6, bead: 26, target: 36, extra: 3 },
  { name: 'Ismétlődő minta, apró gyöngyök', count: 8, bead: 24, target: 32, extra: 3, repeat: true }
];

/** Where the needle's tip is: the beads land there, then slide along the string to the right. */
export const NEEDLE: Pt = p(190, 250);
/** The string runs from the needle to its knot. */
export const STRING_END = BOARD_W - 80;

/** The tray's box on the board, and the middle of it, where a single row of beads sits. */
export const TRAY = { x: 60, y: BOARD_H - 222, w: BOARD_W - 120, h: 212 };
const TRAY_MID = TRAY.y + TRAY.h / 2;

export interface TrayBead {
  id: number;
  color: BeadColor;
  /** Its place in the tray. */
  home: Pt;
}

export interface BeadsRound {
  pattern: BeadColor[];
  tray: TrayBead[];
  bead: number;
  target: number;
}

function shuffle<T>(list: T[], r: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildBeads(level: number, round: number): BeadsRound {
  const lv = BEADS_LEVELS[level];
  const r = rng(round * 97 + level * 13 + 1);
  let pattern: BeadColor[];
  if (lv.repeat) {
    const unit = shuffle(COLORS, r).slice(0, r() < 0.5 ? 2 : 3);
    pattern = Array.from({ length: lv.count }, (_, i) => unit[i % unit.length]);
  } else {
    // No colour twice in a row, so each bead is a new look at the card.
    pattern = [];
    while (pattern.length < lv.count) {
      const c = COLORS[Math.floor(r() * COLORS.length)];
      if (c !== pattern.at(-1)) pattern.push(c);
    }
  }
  const spare = shuffle(COLORS, r).slice(0, lv.extra);
  const colors = shuffle([...pattern, ...spare], r);
  // The tray across the bottom of the board: one row of up to six beads, else two rows, evenly spread.
  const rows = colors.length > 6 ? 2 : 1;
  const perRow = Math.ceil(colors.length / rows);
  const gap = Math.min(150, (BOARD_W - 200) / Math.max(1, perRow - 1));
  const tray = colors.map((color, i) => {
    const row = i < perRow ? 0 : 1;
    const inRow = row === 0 ? perRow : colors.length - perRow;
    const k = row === 0 ? i : i - perRow;
    const x = BOARD_W / 2 + (k - (inRow - 1) / 2) * gap;
    return { id: i, color, home: p(Math.round(x), rows === 1 ? TRAY_MID : TRAY_MID - 50 + row * 100) };
  });
  return { pattern, tray, bead: lv.bead, target: lv.target };
}

/** Where a bead let go lands: on the needle's tip, or anywhere else (back to the tray). */
export function onTip(at: Pt, target: number): boolean {
  return Math.hypot(at.x - NEEDLE.x, at.y - NEEDLE.y) <= target;
}

/** Where the n-th threaded bead sits on the string. */
export function threadedAt(n: number, bead: number): Pt {
  return p(NEEDLE.x + 70 + bead + n * (bead * 2 + 4), NEEDLE.y);
}

/** Stars for a threaded string: by the beads that went back to the tray. */
export function beadStars(misses: number): 1 | 2 | 3 {
  return misses === 0 ? 3 : misses <= 2 ? 2 : 1;
}
