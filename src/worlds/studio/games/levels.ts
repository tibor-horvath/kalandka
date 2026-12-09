// The Festőműhely's level tables, apart from the games that build each task: the level list, the parents' pages
// and the ladder read them on the first load, the games themselves load with the world.

// ---------- road ----------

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

// ---------- lines ----------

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

// ---------- cut ----------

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

// ---------- dots ----------

export interface DotsLevel {
  name: string;
  pictures: string[];
  /** Half the band around each line, and the dots' radius. */
  half: number;
  dot: number;
}

export const DOTS_LEVELS: DotsLevel[] = [
  { name: '5–6 pont', pictures: ['house', 'gem', 'tent'], half: 42, dot: 26 },
  { name: '7–9 pont', pictures: ['crown', 'fish', 'boat'], half: 36, dot: 23 },
  { name: '10–12 pont', pictures: ['star', 'heart', 'mushroom'], half: 31, dot: 21 },
  { name: '13–15 pont', pictures: ['rocket', 'home', 'tree'], half: 27, dot: 19 },
  { name: '16–20 pont', pictures: ['sun', 'flower', 'castle'], half: 24, dot: 17 }
];

// ---------- beads ----------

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
