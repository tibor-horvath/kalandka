import { rng } from '../../../lib/rng';
import { BOARD_H, BOARD_W } from './road';
import { arc, join, p, resample, smooth, type Pt } from './track';

// Vonalvarázs: the strokes that come before writing, painted along a dotted guide: straight lines, arches and waves,
// zigzags and steps, loops, and last the spiral. Each is one stroke from its green start to its end, left to right
// the way writing goes (a spiral winds inwards).

export type LineKind = 'flat' | 'down' | 'up' | 'stand' | 'wave' | 'bridges' | 'cups' | 'zigzag' | 'steps' | 'castle' | 'loops' | 'spring' | 'spiral';

export interface LinesLevel {
  name: string;
  kinds: LineKind[];
  half: number;
}

export const LINES_LEVELS: LinesLevel[] = [
  { name: 'Egyenes vonalak', kinds: ['flat', 'down', 'up', 'stand'], half: 34 },
  { name: 'Ívek és hullámok', kinds: ['wave', 'bridges', 'cups'], half: 31 },
  { name: 'Cikcakk és lépcső', kinds: ['zigzag', 'steps', 'castle'], half: 28 },
  { name: 'Hurkok', kinds: ['loops', 'spring'], half: 26 },
  { name: 'Csiga és vegyes vonalak', kinds: ['spiral', 'wave', 'zigzag', 'loops', 'castle', 'bridges'], half: 24 }
];

/** What Pötty calls each line. */
export const LINE_NAMES: Record<LineKind, string> = {
  flat: 'egyenes vonal',
  down: 'lejtő',
  up: 'emelkedő',
  stand: 'álló vonal',
  wave: 'hullám',
  bridges: 'hidacskák',
  cups: 'kelyhek',
  zigzag: 'cikcakk',
  steps: 'lépcső',
  castle: 'várfal',
  loops: 'hurkok',
  spring: 'rugó',
  spiral: 'csiga'
};

/** The picture Pötty puts the line into, said when it starts. */
export const LINE_STORY: Record<LineKind, string> = {
  flat: 'Húzz egy hosszú, egyenes vonalat, mint egy kifeszített kötél!',
  down: 'Csússzunk le a dombról! Húzd le a vonalat.',
  up: 'Másszunk fel a dombra! Húzd fel a vonalat.',
  stand: 'Essen az eső! Húzd a vonalat fentről lefelé.',
  wave: 'Ringassuk a hullámokat!',
  bridges: 'Ugráljon a nyuszi hídról hídra!',
  cups: 'Rajzoljunk csészéket egymás mellé!',
  zigzag: 'Fel és le, mint a hegycsúcsok!',
  steps: 'Lépkedj fel a lépcsőn!',
  castle: 'Rajzoljuk meg a várfalat!',
  loops: 'Kössünk hurkokat, mint a fonal!',
  spring: 'Tekerjük fel a rugót!',
  spiral: 'Bújjon be a csiga a házába! Kezdd kívül.'
};

const L = 130;
const R = BOARD_W - 130;
const MID = BOARD_H / 2;

/** One line of the given kind, sampled evenly. */
export function linePath(kind: LineKind): Pt[] {
  const w = R - L;
  switch (kind) {
    case 'flat':
      return resample([p(L, MID), p(R, MID)]);
    case 'down':
      return resample([p(L + 60, 110), p(R - 60, BOARD_H - 110)]);
    case 'up':
      return resample([p(L + 60, BOARD_H - 110), p(R - 60, 110)]);
    case 'stand':
      return resample([p(BOARD_W / 2, 80), p(BOARD_W / 2, BOARD_H - 80)]);
    case 'wave': {
      const pts = Array.from({ length: 121 }, (_, i) => p(L + (w * i) / 120, MID - 90 * Math.sin((i / 120) * Math.PI * 6)));
      return resample(pts);
    }
    case 'bridges':
    case 'cups': {
      const n = 4;
      const r = w / n / 2;
      const pieces = Array.from({ length: n }, (_, i) => arc(p(L + r + 2 * r * i, MID + (kind === 'bridges' ? 60 : -60)), r, 120, 180, kind === 'bridges' ? 360 : 0, 30));
      return resample(join(...pieces));
    }
    case 'zigzag': {
      const n = 6;
      return resample(Array.from({ length: n * 2 + 1 }, (_, i) => p(L + (w * i) / (n * 2), i % 2 ? MID - 110 : MID + 110)));
    }
    case 'steps': {
      const n = 5;
      const dx = w / n;
      const dy = 300 / n;
      const pts: Pt[] = [p(L, MID + 150)];
      for (let i = 0; i < n; i++) pts.push(p(L + dx * (i + 1), MID + 150 - dy * i), p(L + dx * (i + 1), MID + 150 - dy * (i + 1)));
      return resample(pts);
    }
    case 'castle': {
      const n = 5;
      const dx = w / (n * 2);
      const pts: Pt[] = [p(L, MID + 70)];
      for (let i = 0; i < n; i++) {
        const x = L + dx * 2 * i;
        pts.push(p(x + dx * 0.5, MID + 70), p(x + dx * 0.5, MID - 70), p(x + dx * 1.5, MID - 70), p(x + dx * 1.5, MID + 70));
      }
      pts.push(p(R, MID + 70));
      return resample(pts);
    }
    case 'loops':
    case 'spring': {
      // A garland of loops: a cycloid-like curve that rolls along, each loop going up and round.
      const n = 5;
      const r = kind === 'loops' ? 62 : 80;
      const pts = Array.from({ length: 241 }, (_, i) => {
        const t = (i / 240) * n * 2 * Math.PI;
        return p(L + 40 + (w - 80) * (i / 240) + 0.9 * r * Math.sin(t) * (kind === 'loops' ? 1 : 0.8), MID + 40 - r * (1 - Math.cos(t)) * (kind === 'loops' ? 1 : 0.85));
      });
      return resample(smooth(pts.filter((_, i) => i % 3 === 0), 6));
    }
    case 'spiral': {
      const turns = 2.5;
      const pts = Array.from({ length: 361 }, (_, i) => {
        const t = i / 360;
        const a = t * turns * 2 * Math.PI + Math.PI;
        const rr = 230 * (1 - t) + 26;
        return p(BOARD_W / 2 + rr * Math.cos(a) * 1.25, MID + rr * Math.sin(a));
      });
      return resample(pts);
    }
  }
}

export interface LinesRound {
  kind: LineKind;
  pts: Pt[];
  half: number;
}

/** The line for a round: each level's kinds in turn, a mixed order on the last level. */
export function buildLines(level: number, round: number): LinesRound {
  const lv = LINES_LEVELS[level];
  const kind = level === LINES_LEVELS.length - 1 ? lv.kinds[Math.floor(rng(round * 17 + 5)() * lv.kinds.length)] : lv.kinds[round % lv.kinds.length];
  return { kind, pts: linePath(kind), half: lv.half };
}
