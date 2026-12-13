import { rng } from '../../../lib/rng';
import { BOARD_W } from './road';
import { p, resample, type Pt } from './track';
import { type DotsLabels, type DotsLevel, DOTS_LEVELS } from './levels';

// Pontról pontra: draw from dot to dot in order until a picture appears, then it colours in and its little details
// (an eye, a door, a window) are drawn on. The dots grow in number (to twenty, as far as the garden counts) and the
// lines between them have to stay straighter. The last levels count in twos, go by letters, or come in two parts,
// where the pen lifts between them.

type XY = [number, number];

/** A little drawing on the finished picture, in its 100 × 100 box: a circle (x, y, r) or a line through points. */
export type Detail = { c: [number, number, number]; fill?: string } | { l: XY[]; fill?: string };

export interface DotPicture {
  id: string;
  /** What the picture is, as Pötty names it at the end: "Egy házikó". */
  name: string;
  /** Its corners in a 100 × 100 box, in drawing order; the last line goes back to the first dot. */
  dots: XY[];
  /** The colour it fills with once finished. */
  fill: string;
  /** A second part (a window, a nose), numbered on after the first: the pen lifts and starts again at its first dot. */
  more?: { dots: XY[]; fill: string };
  /** Drawn on the finished picture. */
  details?: Detail[];
}

const star = (n: number, outer: number, inner: number, turn = -90): XY[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = ((turn + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 ? inner : outer;
    return [Math.round(50 + r * Math.cos(a)), Math.round(52 + r * Math.sin(a))];
  });

const ring = (n: number, cx: number, cy: number, r: number, turn = -90): XY[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((turn + (i * 360) / n) * Math.PI) / 180;
    return [Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))];
  });

const heart = (n: number): XY[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI;
    return [Math.round(50 + 2.75 * 16 * Math.sin(t) ** 3), Math.round(46 - 2.75 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)))];
  });

const INK = '#10233A';
const WHITE = '#FFFFFF';
const GLASS = '#CFE8F7';
const eyes = (y: number, gap: number, r = 4): Detail[] => [
  { c: [50 - gap, y, r], fill: INK },
  { c: [50 + gap, y, r], fill: INK }
];

const ROCKET: XY[] = [[50, 5], [64, 22], [66, 60], [80, 72], [80, 92], [64, 82], [58, 92], [42, 92], [36, 82], [20, 92], [20, 72], [34, 60], [36, 22]];
const HOUSE: XY[] = [[16, 92], [16, 46], [50, 14], [84, 46], [84, 92]];
const CAT: XY[] = [[20, 90], [14, 50], [18, 10], [40, 32], [60, 32], [82, 10], [86, 50], [80, 90]];
const CROWN: XY[] = [[10, 85], [10, 30], [30, 55], [50, 18], [70, 55], [90, 30], [90, 85]];

export const DOT_PICTURES: Record<string, DotPicture> = {
  // 5–6 dots
  house: { id: 'house', name: 'Egy házikó', fill: '#E8577D', dots: [[20, 92], [20, 45], [50, 12], [80, 45], [80, 92]], details: [{ l: [[42, 92], [42, 66], [58, 66], [58, 92]], fill: '#8A5A3C' }, { c: [50, 38, 7], fill: GLASS }] },
  gem: { id: 'gem', name: 'Egy drágakő', fill: '#4FB7B3', dots: [[30, 18], [70, 18], [90, 40], [50, 90], [10, 40]], details: [{ l: [[10, 40], [90, 40]] }, { l: [[30, 18], [40, 40], [50, 90], [60, 40], [70, 18]] }] },
  tent: { id: 'tent', name: 'Egy sátor', fill: '#F2B33D', dots: [[10, 88], [50, 12], [90, 88], [64, 88], [50, 62], [36, 88]], details: [{ l: [[50, 12], [50, 4]] }, { l: [[50, 4], [62, 8], [50, 12]], fill: '#E8577D' }] },
  cup: { id: 'cup', name: 'Egy pohár', fill: '#4FB7B3', dots: [[22, 20], [78, 20], [72, 80], [60, 92], [40, 92], [28, 80]], details: [{ l: [[25, 38], [75, 38]] }, { l: [[56, 30], [66, 4]] }] },
  flag: { id: 'flag', name: 'Egy zászló', fill: '#E8577D', dots: [[22, 95], [22, 8], [85, 26], [36, 44], [36, 95]], details: [{ c: [22, 6, 5], fill: '#FFC93C' }] },
  icecream: { id: 'icecream', name: 'Egy fagyi', fill: '#F7A8C4', dots: [[50, 95], [22, 45], [28, 25], [50, 12], [72, 25], [78, 45]], details: [{ l: [[22, 45], [78, 45]] }, { l: [[36, 45], [50, 70]] }, { l: [[64, 45], [50, 70]] }, { c: [50, 8, 5], fill: '#D9485F' }] },
  // 7–9 dots
  crown: { id: 'crown', name: 'Egy korona', fill: '#FFC93C', dots: CROWN, details: [{ c: [30, 72, 5], fill: '#E8577D' }, { c: [50, 72, 5], fill: '#4FB7B3' }, { c: [70, 72, 5], fill: '#E8577D' }] },
  fish: { id: 'fish', name: 'Egy halacska', fill: '#2E86DE', dots: [[8, 50], [28, 28], [55, 22], [74, 36], [92, 18], [92, 82], [74, 64], [55, 78], [28, 72]], details: [{ c: [26, 44, 5], fill: INK }, { l: [[42, 34], [46, 50], [42, 66]] }] },
  boat: { id: 'boat', name: 'Egy vitorlás', fill: '#C8553D', dots: [[8, 64], [40, 64], [44, 6], [86, 52], [56, 52], [56, 64], [92, 64], [76, 90], [24, 90]], details: [{ c: [38, 75, 4], fill: WHITE }, { c: [52, 75, 4], fill: WHITE }, { c: [66, 75, 4], fill: WHITE }] },
  bell: { id: 'bell', name: 'Egy harang', fill: '#FFC93C', dots: [[40, 10], [60, 10], [66, 28], [70, 62], [86, 80], [14, 80], [30, 62], [34, 28]], details: [{ c: [50, 88, 7], fill: '#F08A24' }, { l: [[30, 62], [70, 62]] }] },
  car: { id: 'car', name: 'Egy autó', fill: '#D9485F', dots: [[6, 78], [6, 56], [24, 52], [36, 30], [66, 30], [78, 52], [94, 56], [94, 78]], details: [{ l: [[40, 36], [62, 36], [70, 50], [32, 50]], fill: GLASS }, { c: [26, 80, 9], fill: INK }, { c: [74, 80, 9], fill: INK }] },
  cat: { id: 'cat', name: 'Egy cica', fill: '#F08A24', dots: CAT, details: [...eyes(52, 14, 5), { l: [[46, 64], [54, 64], [50, 70]], fill: '#E8577D' }, { l: [[50, 70], [50, 76]] }, { l: [[22, 66], [40, 68]] }, { l: [[78, 66], [60, 68]] }] },
  umbrella: { id: 'umbrella', name: 'Egy esernyő', fill: '#9C8ADB', dots: [[8, 52], [22, 28], [50, 12], [78, 28], [92, 52], [58, 52], [58, 92], [42, 92], [42, 52]], details: [{ l: [[50, 12], [30, 52]] }, { l: [[50, 12], [70, 52]] }] },
  lighthouse: { id: 'lighthouse', name: 'Egy világítótorony', fill: WHITE, dots: [[30, 95], [36, 30], [22, 30], [40, 14], [50, 4], [60, 14], [78, 30], [64, 30], [70, 95]], details: [{ l: [[33, 50], [67, 50], [68, 64], [32, 64]], fill: '#D9485F' }, { l: [[31, 78], [69, 78], [70, 92], [30, 92]], fill: '#D9485F' }, { c: [50, 21, 5], fill: '#FFC93C' }] },
  // 10–12 dots
  star: { id: 'star', name: 'Egy csillag', fill: '#FFC93C', dots: star(5, 46, 20), details: [...eyes(50, 8, 3), { l: [[44, 60], [50, 64], [56, 60]] }] },
  heart: { id: 'heart', name: 'Egy szív', fill: '#E8577D', dots: heart(12), details: [{ l: [[22, 30], [28, 22], [36, 20]] }] },
  mushroom: { id: 'mushroom', name: 'Egy gomba', fill: '#D9485F', dots: [[40, 92], [40, 55], [12, 55], [16, 38], [30, 22], [50, 16], [70, 22], [84, 38], [88, 55], [60, 55], [60, 92]], details: [{ c: [32, 40, 6], fill: WHITE }, { c: [52, 30, 5], fill: WHITE }, { c: [68, 44, 6], fill: WHITE }] },
  owl: { id: 'owl', name: 'Egy bagoly', fill: '#A0714F', dots: [[22, 92], [16, 60], [20, 30], [14, 8], [34, 20], [50, 16], [66, 20], [86, 8], [80, 30], [84, 60], [78, 92], [50, 96]], details: [{ c: [36, 40, 10], fill: WHITE }, { c: [64, 40, 10], fill: WHITE }, ...eyes(40, 14, 4), { l: [[46, 52], [54, 52], [50, 60]], fill: '#FFC93C' }] },
  candy: { id: 'candy', name: 'Egy cukorka', fill: '#E8577D', dots: [[6, 30], [24, 42], [34, 30], [66, 30], [76, 42], [94, 30], [94, 70], [76, 58], [66, 70], [34, 70], [24, 58], [6, 70]], details: [{ l: [[44, 30], [38, 70]] }, { l: [[56, 30], [50, 70]] }, { l: [[66, 34], [62, 66]] }] },
  leaf: { id: 'leaf', name: 'Egy falevél', fill: '#3D8F3F', dots: [[42, 96], [42, 84], [24, 72], [12, 48], [22, 24], [50, 6], [78, 24], [88, 48], [76, 72], [58, 84], [58, 96]], details: [{ l: [[50, 84], [50, 14]] }, { l: [[50, 60], [30, 44]] }, { l: [[50, 60], [70, 44]] }, { l: [[50, 38], [36, 26]] }, { l: [[50, 38], [64, 26]] }] },
  // 13–15 dots
  rocket: { id: 'rocket', name: 'Egy rakéta', fill: '#9C8ADB', dots: ROCKET, details: [{ c: [50, 40, 8], fill: GLASS }, { l: [[42, 92], [46, 100], [50, 94], [54, 100], [58, 92]], fill: '#F08A24' }] },
  home: { id: 'home', name: 'Egy ház kéménnyel', fill: '#F08A24', dots: [[15, 92], [15, 45], [50, 12], [62, 23], [62, 8], [72, 8], [72, 32], [85, 45], [85, 92], [60, 92], [60, 68], [40, 68], [40, 92]], details: [{ l: [[24, 54], [36, 54], [36, 66], [24, 66]], fill: GLASS }, { l: [[64, 54], [76, 54], [76, 66], [64, 66]], fill: GLASS }, { c: [56, 82, 2], fill: INK }] },
  tree: {
    id: 'tree',
    name: 'Egy fenyőfa',
    fill: '#3D8F3F',
    dots: [[44, 95], [44, 82], [15, 82], [35, 58], [22, 58], [40, 34], [30, 34], [50, 6], [70, 34], [60, 34], [78, 58], [65, 58], [85, 82], [56, 82], [56, 95]],
    details: [{ c: [50, 22, 4], fill: '#FFC93C' }, { c: [42, 46, 4], fill: '#E8577D' }, { c: [60, 50, 4], fill: '#FFC93C' }, { c: [34, 72, 4], fill: '#2E86DE' }, { c: [54, 68, 4], fill: '#E8577D' }, { c: [70, 76, 4], fill: '#FFC93C' }]
  },
  apple: { id: 'apple', name: 'Egy alma', fill: '#D9485F', dots: [[48, 26], [50, 8], [62, 8], [62, 24], [76, 22], [90, 40], [88, 68], [72, 90], [50, 84], [28, 90], [12, 68], [10, 40], [24, 22]], details: [{ l: [[62, 16], [78, 6], [86, 12], [66, 20]], fill: '#3D8F3F' }, { l: [[24, 44], [28, 34], [36, 30]] }] },
  butterfly: { id: 'butterfly', name: 'Egy pillangó', fill: '#9C8ADB', dots: [[50, 30], [70, 10], [92, 20], [86, 48], [66, 52], [86, 72], [74, 92], [50, 70], [26, 92], [14, 72], [34, 52], [14, 48], [8, 20], [30, 10]], details: [{ l: [[50, 30], [50, 74]] }, { c: [72, 30, 6], fill: '#FFC93C' }, { c: [28, 30, 6], fill: '#FFC93C' }, { c: [70, 72, 5], fill: '#FFC93C' }, { c: [30, 72, 5], fill: '#FFC93C' }] },
  train: { id: 'train', name: 'Egy mozdony', fill: '#2E86DE', dots: [[6, 84], [6, 52], [18, 52], [18, 24], [8, 24], [8, 10], [40, 10], [40, 24], [30, 24], [30, 52], [56, 52], [56, 18], [92, 18], [92, 84]], details: [{ l: [[64, 28], [84, 28], [84, 44], [64, 44]], fill: GLASS }, { c: [24, 84, 9], fill: INK }, { c: [74, 84, 9], fill: INK }] },
  // 16–20 dots
  sun: { id: 'sun', name: 'Egy napocska', fill: '#FFC93C', dots: star(8, 46, 30), details: [...eyes(46, 9, 3), { l: [[40, 58], [50, 64], [60, 58]] }] },
  flower: { id: 'flower', name: 'Egy virág', fill: '#B83D8F', dots: star(10, 46, 30), details: [{ c: [50, 52, 16], fill: '#FFC93C' }] },
  castle: {
    id: 'castle',
    name: 'Egy vár',
    fill: '#8FA3B8',
    dots: [[10, 92], [10, 28], [21, 28], [21, 40], [33, 40], [33, 28], [44, 28], [44, 40], [56, 40], [56, 28], [67, 28], [67, 40], [79, 40], [79, 28], [90, 28], [90, 92], [60, 92], [60, 70], [40, 70], [40, 92]],
    details: [{ l: [[22, 52], [30, 52], [30, 62], [22, 62]], fill: GLASS }, { l: [[70, 52], [78, 52], [78, 62], [70, 62]], fill: GLASS }, { l: [[50, 40], [50, 22]] }, { l: [[50, 22], [62, 25], [50, 28]], fill: '#E8577D' }]
  },
  cactus: { id: 'cactus', name: 'Egy kaktusz', fill: '#3D8F3F', dots: [[38, 95], [38, 62], [20, 62], [12, 54], [12, 28], [24, 28], [24, 48], [38, 48], [38, 10], [62, 10], [62, 38], [76, 38], [76, 18], [88, 18], [88, 50], [62, 50], [62, 95]], details: [{ c: [50, 4, 5], fill: '#E8577D' }, { l: [[46, 30], [46, 80]] }, { l: [[54, 30], [54, 80]] }] },
  robot: {
    id: 'robot',
    name: 'Egy robot',
    fill: '#8FA3B8',
    dots: [[26, 96], [26, 64], [10, 64], [10, 42], [26, 42], [26, 30], [36, 30], [36, 12], [64, 12], [64, 30], [74, 30], [74, 42], [90, 42], [90, 64], [74, 64], [74, 96], [56, 96], [56, 78], [44, 78], [44, 96]],
    details: [{ c: [44, 20, 3], fill: INK }, { c: [56, 20, 3], fill: INK }, { l: [[44, 25], [56, 25]] }, { l: [[50, 12], [50, 4]] }, { c: [50, 4, 3], fill: '#E8577D' }, { c: [42, 50, 4], fill: '#FFC93C' }, { c: [58, 50, 4], fill: '#4FB7B3' }]
  },
  hedgehog: {
    id: 'hedgehog',
    name: 'Egy süni',
    fill: '#A0714F',
    dots: [[6, 70], [22, 56], [24, 40], [34, 46], [36, 28], [48, 38], [54, 20], [62, 36], [72, 24], [76, 42], [88, 36], [86, 54], [96, 62], [90, 82], [70, 82], [66, 92], [56, 82], [34, 82], [30, 92], [22, 82]],
    details: [{ c: [20, 64, 3], fill: INK }, { c: [7, 70, 3], fill: INK }]
  },
  // Two parts: the pen lifts and starts again
  housewin: { id: 'housewin', name: 'Egy ház ablakkal', fill: '#E8577D', dots: HOUSE, more: { dots: [[38, 56], [62, 56], [62, 78], [38, 78]], fill: GLASS }, details: [{ l: [[50, 56], [50, 78]] }, { l: [[38, 67], [62, 67]] }] },
  catface: { id: 'catface', name: 'Egy cica orral', fill: '#F08A24', dots: CAT, more: { dots: [[44, 58], [56, 58], [50, 68]], fill: '#E8577D' }, details: [...eyes(46, 14, 5), { l: [[50, 68], [50, 76]] }, { l: [[20, 64], [38, 66]] }, { l: [[80, 64], [62, 66]] }] },
  crownjewel: { id: 'crownjewel', name: 'Egy korona drágakővel', fill: '#FFC93C', dots: CROWN, more: { dots: [[50, 56], [57, 66], [50, 76], [43, 66]], fill: '#E8577D' } },
  rocketwin: { id: 'rocketwin', name: 'Egy rakéta ablakkal', fill: '#9C8ADB', dots: ROCKET, more: { dots: [[50, 32], [56, 42], [50, 52], [44, 42]], fill: GLASS }, details: [{ l: [[42, 92], [46, 100], [50, 94], [54, 100], [58, 92]], fill: '#F08A24' }] },
  snowman: {
    id: 'snowman',
    name: 'Egy hóember',
    fill: '#E6F1FA',
    dots: ring(6, 50, 22, 15, 0),
    more: { dots: ring(10, 50, 72, 26, -72), fill: '#E6F1FA' },
    details: [...eyes(19, 5, 2), { l: [[50, 24], [60, 26], [50, 28]], fill: '#F08A24' }, { c: [50, 62, 3], fill: INK }, { c: [50, 74, 3], fill: INK }, { c: [50, 86, 3], fill: INK }]
  }
};

/** The picture's box on the board: 440 tall, centred. */
const SIZE = 4.6;
const OX = BOARD_W / 2 - 50 * SIZE;
const OY = 30;

export const dotAt = ([x, y]: XY): Pt => p(OX + x * SIZE, OY + y * SIZE);
/** A length in the picture's box, on the board. */
export const dotScale = (n: number) => n * SIZE;

// ---------- the labels ----------

/** The letters the letter level goes by: the plain ones of the ABC, in order (no accents or double letters). */
export const LETTERS = 'ABCDEFGHIJKLMNOP'.split('');
/** How Pötty says each letter. */
const LETTER_NAMES = ['á', 'bé', 'cé', 'dé', 'é', 'ef', 'gé', 'há', 'i', 'jé', 'ká', 'el', 'em', 'en', 'o', 'pé'];

/** What dot `i` (from 0) is labelled with. */
export function dotLabel(labels: DotsLabels, i: number): string {
  if (labels === 'letters') return LETTERS[i];
  return String(labels === 'twos' ? (i + 1) * 2 : i + 1);
}

/** How Pötty says dot `i`'s label. */
export function dotLabelSpoken(labels: DotsLabels, i: number, count: (n: number) => string): string {
  if (labels === 'letters') return LETTER_NAMES[i];
  return count(labels === 'twos' ? (i + 1) * 2 : i + 1);
}

// ---------- a round ----------

export interface DotsRound {
  picture: DotPicture;
  /** Every dot, the second part's numbered on after the first's. */
  dots: Pt[];
  /** How many of `dots` each part has. */
  parts: number[];
  /** Each part's line through its dots and back to its first, one after another, sampled evenly. */
  pts: Pt[];
  /** Where each dot is along `pts` (sample index), and after each part where its line is back at its first dot. */
  marks: number[];
  /** Which dot each mark is at. */
  order: number[];
  /** The sample where each part but the last ends: the pen lifts there and starts the next part at the following one. */
  breaks: number[];
  labels: DotsLabels;
  half: number;
  dot: number;
  ringAfter: number;
  /** Only the line to the next dot is shown, once its ring is (from the third level). */
  lane: 'all' | 'next';
  /** Pötty asks, halfway through, what the picture will be. */
  guess: boolean;
}

/** Pictures one visit (one day) draws on a level: a few, again and again; another day, others. */
export const VISIT_PICTURES = 3;

/** A day ("2026-12-13") as a number, to pick that day's pictures by. */
function dayNumber(day: string): number {
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) % 1_000_003;
  return h;
}

/** The pictures a visit on this level draws: VISIT_PICTURES of them, picked by the day; all of them without a day. */
export function visitPictures(level: number, day?: string): string[] {
  const all = DOTS_LEVELS[level].pictures;
  if (day === undefined || all.length <= VISIT_PICTURES) return all;
  const r = rng(dayNumber(day) * 11 + level * 101 + 5);
  return all
    .map((id) => ({ id, k: r() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, VISIT_PICTURES)
    .map((x) => x.id);
}

/** A picture's dots, part by part, on the board. */
export function pictureParts(picture: DotPicture): Pt[][] {
  return [picture.dots, ...(picture.more ? [picture.more.dots] : [])].map((part) => part.map(dotAt));
}

/** The round's picture: the level's pictures in a shuffled turn (the visit's few, given the day; the paper sheets give none). */
export function buildDots(level: number, round: number, day?: string): DotsRound {
  const lv = DOTS_LEVELS[level];
  const pictures = visitPictures(level, day);
  const lap = Math.floor(round / pictures.length);
  const order0 = pictures.map((id, i) => ({ id, k: rng(lap * 13 + i + level * 101)() })).sort((a, b) => a.k - b.k);
  const picture = DOT_PICTURES[order0[round % pictures.length].id];
  const parts = pictureParts(picture);
  const pts: Pt[] = [];
  const marks: number[] = [];
  const order: number[] = [];
  const breaks: number[] = [];
  let first = 0;
  parts.forEach((part, k) => {
    if (k > 0) breaks.push(pts.length - 1);
    // Each side sampled on its own, so every dot falls exactly on a sample.
    pts.push(part[0]);
    marks.push(pts.length - 1);
    order.push(first);
    const corners = [...part, part[0]];
    for (let i = 1; i < corners.length; i++) {
      pts.push(...resample([corners[i - 1], corners[i]]).slice(1));
      marks.push(pts.length - 1);
      order.push(first + (i % part.length));
    }
    first += part.length;
  });
  return {
    picture,
    dots: parts.flat(),
    parts: parts.map((q) => q.length),
    pts,
    marks,
    order,
    breaks,
    labels: lv.labels ?? 'count',
    half: lv.half,
    dot: lv.dot,
    ringAfter: lv.ringAfter,
    lane: lv.ringAfter === 0 ? 'all' : 'next',
    guess: level > 0
  };
}

/** The marks reached so far: every mark the line has passed. */
export function dotsReached(marks: number[], idx: number): number {
  return marks.filter((m) => m <= idx).length;
}

/** Three pictures to guess from, the right one among them, in a shuffled order. */
export function guessChoices(picture: DotPicture, seed: number): DotPicture[] {
  const r = rng(seed * 17 + picture.id.length * 3 + 1);
  const others = Object.values(DOT_PICTURES)
    .filter((q) => q.id !== picture.id && q.name !== picture.name && !q.more && q.dots !== picture.dots)
    .map((q) => ({ q, k: r() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, 2)
    .map((x) => x.q);
  return [picture, ...others].map((q) => ({ q, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.q);
}

export { type DotsLevel, DOTS_LEVELS };
