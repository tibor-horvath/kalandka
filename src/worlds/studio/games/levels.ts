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
  { name: 'Szűk szerpentin', half: 26, bends: 0, swing: 0, hairpins: true },
  { name: 'Keskeny hullámos út', half: 21, bends: 6, swing: 0.75 },
  { name: 'Keskeny szerpentin', half: 17, bends: 0, swing: 0, hairpins: true }
];

// ---------- lines ----------

export type LineKind = 'flat' | 'down' | 'up' | 'stand' | 'wave' | 'bridges' | 'cups' | 'zigzag' | 'steps' | 'castle' | 'loops' | 'spring' | 'spiral';

export interface LinesLevel {
  name: string;
  kinds: LineKind[];
  half: number;
  /** The kinds come in a mixed order instead of each in turn. */
  mixed?: boolean;
}

export const LINES_LEVELS: LinesLevel[] = [
  { name: 'Egyenes vonalak', kinds: ['stand', 'flat', 'down', 'up'], half: 34 },
  { name: 'Ívek és hullámok', kinds: ['wave', 'bridges', 'cups'], half: 31 },
  { name: 'Cikcakk és lépcső', kinds: ['zigzag', 'steps', 'castle'], half: 28 },
  { name: 'Hurkok', kinds: ['loops', 'spring'], half: 26 },
  { name: 'Csiga és vegyes vonalak', kinds: ['spiral', 'wave', 'zigzag', 'loops', 'castle', 'bridges'], half: 24, mixed: true },
  { name: 'Vegyes vonalak, vékony sáv', kinds: ['wave', 'zigzag', 'steps', 'loops', 'spring', 'castle', 'bridges'], half: 19, mixed: true },
  { name: 'Csiga, hajszálvékony sáv', kinds: ['spiral', 'wave', 'zigzag', 'loops', 'spring', 'castle'], half: 15, mixed: true }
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

/** What the dots are labelled with: counting on (1, 2, 3), counting in twos (2, 4, 6) or the ABC (A, B, C). */
export type DotsLabels = 'count' | 'twos' | 'letters';

export interface DotsLevel {
  name: string;
  /** The level's pictures (see DOT_PICTURES in dots.ts): a visit draws a few of them, the paper sheets all. */
  pictures: string[];
  /** Half the band around each line, and the dots' radius. */
  half: number;
  dot: number;
  /**
   * How long the next dot waits before its ring (and the line to it) shows, in ms: 0 rings it at once and shows the
   * whole way. On the first two levels the ring always leads (a five-year-old may not read the numbers yet); from the
   * third the child looks for the number first, and the ring comes only after a pause, a slip, or when asked. The
   * pause grows with the levels.
   */
  ringAfter: number;
  /** Counting on unless said. */
  labels?: DotsLabels;
}

const L5 = ['house', 'gem', 'tent', 'cup', 'flag', 'icecream'];
const L9 = ['crown', 'fish', 'boat', 'bell', 'car', 'cat', 'umbrella', 'lighthouse'];
const L12 = ['star', 'heart', 'mushroom', 'owl', 'candy', 'leaf'];
const L15 = ['rocket', 'home', 'tree', 'apple', 'butterfly', 'train'];
const L20 = ['sun', 'flower', 'castle', 'cactus', 'robot', 'hedgehog'];

export const DOTS_LEVELS: DotsLevel[] = [
  { name: '5–6 pont', pictures: L5, half: 42, dot: 26, ringAfter: 0 },
  { name: '7–9 pont', pictures: L9, half: 36, dot: 23, ringAfter: 0 },
  { name: '10–12 pont', pictures: L12, half: 31, dot: 21, ringAfter: 3000 },
  { name: '13–15 pont', pictures: L15, half: 27, dot: 19, ringAfter: 4000 },
  { name: '16–20 pont', pictures: L20, half: 24, dot: 17, ringAfter: 5000 },
  { name: '10–15 pont, vékony sáv', pictures: [...L12, ...L15], half: 19, dot: 16, ringAfter: 5000 },
  { name: '13–20 pont, hajszálvékony sáv', pictures: [...L15, ...L20], half: 15, dot: 14, ringAfter: 6000 },
  { name: '10–15 pont, kettesével', pictures: [...L12, ...L15], half: 24, dot: 19, ringAfter: 5000, labels: 'twos' },
  { name: '5–12 pont, betűkkel', pictures: [...L5, ...L9.slice(0, 6), 'owl', 'candy', 'leaf'], half: 24, dot: 19, ringAfter: 5000, labels: 'letters' },
  { name: '9–17 pont, két részben', pictures: ['housewin', 'catface', 'crownjewel', 'rocketwin', 'snowman'], half: 22, dot: 16, ringAfter: 5000 }
];

// ---------- copy ----------

export interface CopyLevel {
  name: string;
  /** The shapes of the level (see COPY_SHAPES in copy.ts), each in turn. */
  shapes: string[];
  /** How far, in the shape's 100 × 100 box, the copy may lie from the model and still be on it. */
  tol: number;
}

/**
 * In the order children copy shapes: lines and the circle (3), the cross and the square (4–5), slants, X and triangle
 * (5–6), shapes built of those (6), the diamond and overlapping rings (7), the star last.
 */
export const COPY_LEVELS: CopyLevel[] = [
  { name: 'Vonalak és kör', shapes: ['stand', 'lie', 'circle', 'parallel', 'corner'], tol: 16 },
  { name: 'Kereszt, négyzet, téglalap', shapes: ['cross', 'square', 'tee', 'rect', 'ushape', 'circle'], tol: 14 },
  { name: 'Ferde vonalak, háromszög', shapes: ['slash', 'backslash', 'ex', 'triangle', 'roof', 'vee', 'zig'], tol: 12 },
  { name: 'Házikó, nyíl, fenyő', shapes: ['house', 'arrow', 'flag', 'pine', 'lollipop'], tol: 11 },
  { name: 'Ablak, boríték, lépcső', shapes: ['window', 'envelope', 'boxx', 'stairs', 'house'], tol: 10 },
  { name: 'Rombusz, hatszög, karikák', shapes: ['diamond', 'rings', 'hexagon', 'kite', 'envelope'], tol: 9 },
  { name: 'Csillag, szív és vegyes formák', shapes: ['star', 'heart', 'rings', 'kite', 'hexagon', 'window', 'boxx'], tol: 8 }
];

// ---------- maze ----------

export interface MazeLevel {
  name: string;
  /** The maze's cells across and down. */
  cols: number;
  rows: number;
}

export const MAZE_LEVELS: MazeLevel[] = [
  { name: 'Kis útvesztő', cols: 4, rows: 3 },
  { name: 'Több elágazás', cols: 6, rows: 4 },
  { name: 'Hosszabb út', cols: 8, rows: 5 },
  { name: 'Keskeny folyosók', cols: 10, rows: 6 },
  { name: 'Nagy útvesztő', cols: 13, rows: 7 }
];

// ---------- colour ----------

export interface ColourLevel {
  name: string;
  pictures: string[];
  /** The crayon's half width, in board units. */
  brush: number;
  /**
   * The share of a part to colour before it counts as done and fills in smoothly; and no white patch may be left in it
   * either (see partDone in colour.ts), so a small tip left white keeps the part waiting.
   */
  need: number;
  /**
   * How deep, in coverage cells every way, an uncoloured patch must be before it keeps a part waiting (see partDone in
   * colour.ts): the first level lets a five-year-old leave bigger gaps, so no one hunts for the last white speck.
   */
  patch: number;
}

export const COLOUR_LEVELS: ColourLevel[] = [
  { name: 'Nagy foltok', pictures: ['ball', 'egg', 'leaf', 'cloud', 'apple', 'heart', 'star'], brush: 30, need: 0.75, patch: 4 },
  { name: 'Két-három rész', pictures: ['house', 'fish', 'mushroom', 'icecream', 'balloon', 'pear', 'tent'], brush: 26, need: 0.88, patch: 2 },
  { name: 'Több rész', pictures: ['tree', 'boat', 'car', 'snowman', 'spotty', 'cake', 'kite'], brush: 22, need: 0.88, patch: 2 },
  { name: 'Apró részek', pictures: ['flower', 'ladybird', 'rocket', 'castle', 'owl', 'snail', 'robot'], brush: 18, need: 0.88, patch: 2 },
  { name: 'Részletes kép', pictures: ['butterfly', 'train', 'turtle', 'cat', 'village', 'clown', 'peacock'], brush: 15, need: 0.88, patch: 2 }
];
