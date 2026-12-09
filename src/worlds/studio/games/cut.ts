import { rng } from '../../../lib/rng';
import { arc, p, resample, type Pt } from './track';

// Ollócska: lead the scissors along the dashed line on a sheet of paper, edge to edge, until the sheet falls in two;
// on the top level the scissors go round a shape and cut it out. The line is narrower than Vonalvarázs's, and the
// scissors only ever cut forward along it.

/** The sheet of paper on the board. */
export const PAPER = { x: 110, y: 50, w: 780, h: 460 };

export type CutKind = 'straight' | 'slant' | 'corner' | 'wave' | 'hills' | 'zigzag' | 'teeth' | 'circle' | 'heart' | 'star';

export interface CutLevel {
  name: string;
  kinds: CutKind[];
  half: number;
}

export const CUT_LEVELS: CutLevel[] = [
  { name: 'Egyenes vágás', kinds: ['straight'], half: 32 },
  { name: 'Ferde és törött vágás', kinds: ['slant', 'corner'], half: 28 },
  { name: 'Hullámos vágás', kinds: ['wave', 'hills'], half: 25 },
  { name: 'Cikcakk vágás', kinds: ['zigzag', 'teeth'], half: 22 },
  { name: 'Körbevágás', kinds: ['circle', 'heart', 'star'], half: 22 }
];

/** What comes off the sheet: a shape cut out, or the sheet cut in two. */
export const CUT_SHAPES: Partial<Record<CutKind, string>> = { circle: 'kört', heart: 'szívet', star: 'csillagot' };

const LEFT = PAPER.x;
const RIGHT = PAPER.x + PAPER.w;
const MID = PAPER.y + PAPER.h / 2;
const CX = PAPER.x + PAPER.w / 2;

function across(ys: (x: number) => number, n = 120): Pt[] {
  return resample(Array.from({ length: n + 1 }, (_, i) => p(LEFT + (PAPER.w * i) / n, ys(LEFT + (PAPER.w * i) / n))));
}

/** The cut line: from the left edge to the right one, or round a shape back to its start. */
export function cutPath(kind: CutKind): Pt[] {
  switch (kind) {
    case 'straight':
      return resample([p(LEFT, MID), p(RIGHT, MID)]);
    case 'slant':
      return resample([p(LEFT, MID - 110), p(RIGHT, MID + 110)]);
    case 'corner':
      return resample([p(LEFT, MID + 100), p(CX, MID - 110), p(RIGHT, MID + 100)]);
    case 'wave':
      return across((x) => MID - 80 * Math.sin(((x - LEFT) / PAPER.w) * Math.PI * 4));
    case 'hills':
      return across((x) => MID + 60 - 120 * Math.abs(Math.sin(((x - LEFT) / PAPER.w) * Math.PI * 3)));
    case 'zigzag':
      return resample(Array.from({ length: 9 }, (_, i) => p(LEFT + (PAPER.w * i) / 8, i % 2 ? MID - 90 : MID + 90)));
    case 'teeth': {
      const pts: Pt[] = [p(LEFT, MID + 60)];
      const n = 6;
      const dx = PAPER.w / n;
      for (let i = 0; i < n; i++) pts.push(p(LEFT + dx * (i + 0.5), MID - 70), p(LEFT + dx * (i + 1), MID + 60));
      return resample(pts);
    }
    case 'circle':
      return resample(arc(p(CX, MID), 170, 170, -90, 270, 96));
    case 'heart': {
      const pts = Array.from({ length: 121 }, (_, i) => {
        const t = (i / 120) * 2 * Math.PI;
        return p(CX + 11.5 * 16 * Math.sin(t) ** 3, MID - 10 - 11.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)));
      });
      return resample(pts);
    }
    case 'star': {
      const pts = Array.from({ length: 11 }, (_, i) => {
        const a = ((-90 + i * 36) * Math.PI) / 180;
        const r = i % 2 ? 90 : 200;
        return p(CX + r * Math.cos(a), MID + 15 + r * Math.sin(a));
      });
      return resample(pts);
    }
  }
}

export interface CutRound {
  kind: CutKind;
  pts: Pt[];
  half: number;
  /** A shape cut out of the middle, rather than the sheet cut in two. */
  closed: boolean;
}

export function buildCut(level: number, round: number): CutRound {
  const lv = CUT_LEVELS[level];
  const kind = lv.kinds[(round + Math.floor(rng(level * 41 + Math.floor(round / lv.kinds.length))() * lv.kinds.length)) % lv.kinds.length];
  const closed = kind in CUT_SHAPES;
  // Each sheet a little different: a line higher or lower and sometimes upside down, a shape further left or right.
  const r = rng(round * 97 + level * 13 + 5);
  const shift = (r() - 0.5) * 2;
  const flip = r() < 0.5;
  const pts = cutPath(kind).map((q) =>
    closed ? p(q.x + shift * 150, q.y) : p(q.x, MID + (flip ? MID - q.y : q.y - MID) + shift * (kind === 'straight' ? 150 : 50))
  );
  return { kind, pts, half: lv.half, closed };
}

/** The two halves of a sheet cut edge to edge: the cut line closed along the top edge, and along the bottom one. */
export function halves(pts: Pt[]): [Pt[], Pt[]] {
  const top = [...pts, p(RIGHT, PAPER.y), p(LEFT, PAPER.y)];
  const bottom = [...pts, p(RIGHT, PAPER.y + PAPER.h), p(LEFT, PAPER.y + PAPER.h)];
  return [top, bottom];
}

