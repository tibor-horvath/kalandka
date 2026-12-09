import { rng } from '../../../lib/rng';
import { arc, join, p, resample, smooth, type Pt } from './track';

// Kanyargós út: drive Pötty's little paint car along a winding road, from the start to the flag. The road narrows
// and bends more level by level; a car that leaves the road still drives on, only that stretch counts as off it.

/** The board every Festőműhely game draws on. */
export const BOARD_W = 1000;
export const BOARD_H = 560;

export interface RoadLevel {
  name: string;
  /** Half the road's width. */
  half: number;
  /** Turns of the road between start and flag, and how far up and down they swing (0 … 1 of the board). */
  bends: number;
  swing: number;
  /** A road that winds back and forth across the board in hairpins. */
  hairpins?: boolean;
}

export const ROAD_LEVELS: RoadLevel[] = [
  { name: 'Széles, egyenes út', half: 54, bends: 1, swing: 0.12 },
  { name: 'Széles, kanyargós út', half: 48, bends: 3, swing: 0.5 },
  { name: 'Keskenyebb út', half: 38, bends: 3, swing: 0.6 },
  { name: 'Hullámos út', half: 31, bends: 5, swing: 0.7 },
  { name: 'Szűk szerpentin', half: 26, bends: 0, swing: 0, hairpins: true }
];

export interface RoadRound {
  pts: Pt[];
  half: number;
  /** The road goes right to left this time. */
  leftward: boolean;
}

const MARGIN = 110;

/** A road across the board: the turns are drawn at random, then smoothed into one curve. */
export function buildRoad(level: number, round: number): RoadRound {
  const lv = ROAD_LEVELS[level];
  const r = rng(round * 131 + level * 7 + 3);
  const leftward = r() < 0.5;
  if (lv.hairpins) {
    const rows = [120, 280, 440];
    const turn = 80;
    const [a, b] = [MARGIN + turn - 40, BOARD_W - MARGIN - turn + 40];
    // The road starts and ends a little way in, by chance, and may wind up from the bottom instead.
    const start = r() * 220;
    const stop = r() * 220;
    const upward = r() < 0.5;
    const pieces: Pt[][] = [];
    rows.forEach((y, i) => {
      const toRight = i % 2 === 0;
      const from = i === 0 ? start : 0;
      const to = i === rows.length - 1 ? stop : 0;
      pieces.push(toRight ? [p(a + from, y), p(b - to, y)] : [p(b - from, y), p(a + to, y)]);
      if (i < rows.length - 1) pieces.push(toRight ? arc(p(b, y + turn), turn, turn, -90, 90, 24) : arc(p(a, y + turn), turn, turn, -90, -270, 24));
    });
    const pts = resample(join(...pieces)).map((q) => (upward ? p(q.x, BOARD_H - q.y) : q));
    return { pts: leftward ? pts.map((q) => p(BOARD_W - q.x, q.y)) : pts, half: lv.half, leftward };
  }
  const mid = BOARD_H / 2;
  const span = (BOARD_H / 2 - lv.half - 50) * lv.swing;
  const n = lv.bends + 2;
  let up = r() < 0.5;
  const knots: Pt[] = Array.from({ length: n }, (_, i) => {
    const x = MARGIN + ((BOARD_W - 2 * MARGIN) * i) / (n - 1);
    if (i === 0 || i === n - 1) return p(x, mid + (r() - 0.5) * span * 0.6);
    up = !up;
    return p(x, mid + (up ? -1 : 1) * span * (0.6 + r() * 0.4));
  });
  const pts = resample(smooth(knots, 24));
  // Mirrored, the road starts on the right and runs to the left.
  return { pts: leftward ? pts.map((q) => p(BOARD_W - q.x, q.y)) : pts, half: lv.half, leftward };
}
