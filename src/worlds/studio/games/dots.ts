import { rng } from '../../../lib/rng';
import { BOARD_W } from './road';
import { p, resample, type Pt } from './track';

// Pontról pontra: draw from dot to dot in number order until a picture appears, then it colours in. The dots grow
// in number (to twenty, as far as the garden counts) and the lines between them have to stay straighter.

export interface DotPicture {
  id: string;
  /** What the picture is, as Pötty names it at the end: "Egy házikó!". */
  name: string;
  /** Its corners in a 100 × 100 box, in drawing order; the last line goes back to the first dot. */
  dots: [number, number][];
  /** The colour it fills with once finished. */
  fill: string;
}

const star = (n: number, outer: number, inner: number, turn = -90): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = ((turn + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 ? inner : outer;
    return [Math.round(50 + r * Math.cos(a)), Math.round(52 + r * Math.sin(a))];
  });

const heart = (n: number): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI;
    return [Math.round(50 + 2.6 * 16 * Math.sin(t) ** 3), Math.round(46 - 2.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)))];
  });

export const DOT_PICTURES: Record<string, DotPicture> = {
  house: { id: 'house', name: 'Egy házikó', fill: '#E8577D', dots: [[20, 92], [20, 45], [50, 12], [80, 45], [80, 92]] },
  gem: { id: 'gem', name: 'Egy drágakő', fill: '#4FB7B3', dots: [[30, 18], [70, 18], [90, 40], [50, 90], [10, 40]] },
  tent: { id: 'tent', name: 'Egy sátor', fill: '#F2B33D', dots: [[10, 88], [50, 12], [90, 88], [64, 88], [50, 62], [36, 88]] },
  crown: { id: 'crown', name: 'Egy korona', fill: '#FFC93C', dots: [[10, 85], [10, 30], [30, 55], [50, 18], [70, 55], [90, 30], [90, 85]] },
  fish: { id: 'fish', name: 'Egy halacska', fill: '#2E86DE', dots: [[8, 50], [28, 28], [55, 22], [74, 36], [92, 18], [92, 82], [74, 64], [55, 78], [28, 72]] },
  boat: { id: 'boat', name: 'Egy vitorlás', fill: '#C8553D', dots: [[10, 62], [46, 62], [46, 8], [84, 56], [54, 56], [54, 62], [90, 62], [75, 88], [25, 88]] },
  star: { id: 'star', name: 'Egy csillag', fill: '#FFC93C', dots: star(5, 46, 20) },
  heart: { id: 'heart', name: 'Egy szív', fill: '#E8577D', dots: heart(12) },
  mushroom: { id: 'mushroom', name: 'Egy gomba', fill: '#D9485F', dots: [[40, 92], [40, 55], [12, 55], [16, 38], [30, 22], [50, 16], [70, 22], [84, 38], [88, 55], [60, 55], [60, 92]] },
  rocket: { id: 'rocket', name: 'Egy rakéta', fill: '#9C8ADB', dots: [[50, 5], [64, 22], [66, 60], [80, 72], [80, 92], [64, 82], [58, 92], [42, 92], [36, 82], [20, 92], [20, 72], [34, 60], [36, 22]] },
  home: { id: 'home', name: 'Egy ház kéménnyel', fill: '#F08A24', dots: [[15, 92], [15, 45], [50, 12], [62, 23], [62, 8], [72, 8], [72, 32], [85, 45], [85, 92], [60, 92], [60, 68], [40, 68], [40, 92]] },
  tree: {
    id: 'tree',
    name: 'Egy fenyőfa',
    fill: '#3D8F3F',
    dots: [[44, 95], [44, 82], [15, 82], [35, 58], [22, 58], [40, 34], [30, 34], [50, 6], [70, 34], [60, 34], [78, 58], [65, 58], [85, 82], [56, 82], [56, 95]]
  },
  sun: { id: 'sun', name: 'Egy napocska', fill: '#FFC93C', dots: star(8, 46, 30) },
  flower: { id: 'flower', name: 'Egy virág', fill: '#B83D8F', dots: star(10, 46, 30) },
  castle: {
    id: 'castle',
    name: 'Egy vár',
    fill: '#8FA3B8',
    dots: [[10, 92], [10, 28], [22, 28], [22, 40], [34, 40], [34, 28], [46, 28], [46, 40], [54, 40], [54, 28], [66, 28], [66, 40], [78, 40], [78, 28], [90, 28], [90, 92], [60, 92], [60, 70], [40, 70], [40, 92]]
  }
};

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

/** The picture's box on the board: 440 tall, centred. */
const SIZE = 4.6;
const OX = BOARD_W / 2 - 50 * SIZE;
const OY = 30;

export const dotAt = ([x, y]: [number, number]): Pt => p(OX + x * SIZE, OY + y * SIZE);

export interface DotsRound {
  picture: DotPicture;
  dots: Pt[];
  /** The line through every dot and back to the first, sampled evenly. */
  pts: Pt[];
  /** Where each dot is along `pts` (sample index); the last is the way back to dot 1. */
  marks: number[];
  half: number;
  dot: number;
}

export function buildDots(level: number, round: number): DotsRound {
  const lv = DOTS_LEVELS[level];
  const lap = Math.floor(round / lv.pictures.length);
  const order = lv.pictures.map((id, i) => ({ id, k: rng(lap * 13 + i + level * 101)() })).sort((a, b) => a.k - b.k);
  const picture = DOT_PICTURES[order[round % lv.pictures.length].id];
  const dots = picture.dots.map(dotAt);
  const corners = [...dots, dots[0]];
  // Each side sampled on its own, so every dot falls exactly on a sample.
  const pts: Pt[] = [dots[0]];
  const marks = [0];
  for (let i = 1; i < corners.length; i++) {
    pts.push(...resample([corners[i - 1], corners[i]]).slice(1));
    marks.push(pts.length - 1);
  }
  return { picture, dots, pts, marks, half: lv.half, dot: lv.dot };
}

/** The dots reached so far: every dot whose mark the line has passed. */
export function dotsReached(marks: number[], idx: number): number {
  return marks.filter((m) => m <= idx).length;
}
