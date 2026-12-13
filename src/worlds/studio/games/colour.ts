import { rng } from '../../../lib/rng';
import { BOARD_H } from './road';
import { STEP, p, pathData, type Pt } from './track';
import { type ColourLevel, COLOUR_LEVELS } from './levels';

// Kifestő: colour a picture in, part by part, with a crayon of the child's own choosing, and keep the colour inside
// the lines. Each stroke belongs to the part it starts in; the crayon may touch that part's line, but colour beyond
// it is colour outside. A part counts as done once most of it is coloured, and then it fills in smoothly. The
// pictures get more parts, smaller ones, level by level, and the crayon a little thinner. The share of the colour
// that stayed inside its part is the task's measure, as a drawing game's line is. Pure geometry, so it can be tested.

// ---------- shapes, in a picture's 100 × 100 box ----------

type Shape = Pt[];

const rad = (deg: number) => (deg * Math.PI) / 180;

/** An ellipse, turned `turn` degrees. */
function ell(cx: number, cy: number, rx: number, ry = rx, turn = 0, n = 40): Shape {
  const t = rad(turn);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    return p(cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t));
  });
}

const circ = (cx: number, cy: number, r: number) => ell(cx, cy, r, r);

/** A part of an ellipse from a0 to a1 degrees, closed by a straight line (a half moon, a dome). */
function slice(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 30): Shape {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = rad(a0 + ((a1 - a0) * i) / n);
    return p(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  });
}

const poly = (...xy: number[]): Shape => Array.from({ length: xy.length / 2 }, (_, i) => p(xy[i * 2], xy[i * 2 + 1]));

const rect = (x: number, y: number, w: number, h: number): Shape => poly(x, y, x + w, y, x + w, y + h, x, y + h);

/** A smooth closed shape through the points (closed Catmull–Rom). */
function blob(...xy: number[]): Shape {
  const pts = poly(...xy);
  const n = pts.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push(
        p(
          0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        )
      );
    }
  }
  return out;
}

/** A star or a sun's rays: `n` points between radius `ro` and `ri`. */
function star(cx: number, cy: number, n: number, ro: number, ri: number, turn = -90): Shape {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = rad(turn + (i * 180) / n);
    const r = i % 2 ? ri : ro;
    return p(cx + r * Math.cos(a), cy + r * Math.sin(a));
  });
}

function heartShape(cx: number, cy: number, s: number): Shape {
  return Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * 2 * Math.PI;
    return p(cx + s * 16 * Math.sin(t) ** 3, cy - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)));
  });
}

// ---------- the pictures ----------

export interface ColourPart {
  /** As Pötty names it: "a tető". */
  name: string;
  shape: Shape;
}

export interface ColourPicture {
  id: string;
  /** What it is, as Pötty says at the end: "Egy házikó". */
  name: string;
  /**
   * Its parts, the one on top first: where parts overlap (a spot on a wing, a window in a wall), a point belongs to the
   * first part listed that holds it, and the parts are drawn from the last up.
   */
  parts: ColourPart[];
}

const part = (name: string, shape: Shape): ColourPart => ({ name, shape });
const pic = (id: string, name: string, ...parts: ColourPart[]): ColourPicture => ({ id, name, parts });

export const COLOUR_PICTURES: Record<string, ColourPicture> = Object.fromEntries(
  [
    // ----- big patches: one or two parts -----
    pic('ball', 'Egy labda', part('a labda bal fele', slice(50, 50, 44, 44, 90, 270)), part('a labda jobb fele', slice(50, 50, 44, 44, -90, 90))),
    pic('egg', 'Egy tojás', part('a tojás', ell(50, 52, 34, 45))),
    pic('leaf', 'Egy falevél', part('a levél', blob(50, 4, 78, 30, 84, 62, 50, 96, 16, 62, 22, 30))),
    pic('cloud', 'Egy felhő', part('a felhő', blob(8, 66, 14, 46, 32, 40, 42, 20, 64, 22, 74, 40, 92, 46, 94, 68, 72, 80, 30, 80))),
    pic('apple', 'Egy alma', part('a levél', ell(64, 12, 15, 8, -25)), part('az alma', blob(50, 28, 76, 22, 92, 50, 80, 86, 50, 94, 20, 86, 8, 50, 24, 22))),
    pic('heart', 'Egy szív', part('a szív', heartShape(50, 48, 2.7))),
    pic('star', 'Egy csillag', part('a csillag', star(50, 54, 5, 48, 24))),

    // ----- two or three parts -----
    pic(
      'house',
      'Egy házikó',
      part('az ajtó', rect(42, 64, 18, 32)),
      part('a fal', rect(16, 46, 70, 50)),
      part('a tető', poly(8, 48, 51, 6, 94, 48))
    ),
    pic('fish', 'Egy halacska', part('az uszony', poly(38, 30, 58, 14, 64, 34)), part('a hal', ell(42, 54, 34, 22)), part('a farka', poly(70, 54, 96, 30, 96, 78))),
    pic('mushroom', 'Egy gomba', part('a kalap', blob(6, 52, 18, 22, 50, 8, 82, 22, 94, 52, 50, 56)), part('a tönk', blob(36, 52, 64, 52, 66, 94, 34, 94))),
    pic('icecream', 'Egy fagyi', part('a felső gombóc', circ(50, 22, 18)), part('az alsó gombóc', ell(50, 46, 28, 20)), part('a tölcsér', poly(24, 54, 76, 54, 50, 98))),
    pic('balloon', 'Egy hőlégballon', part('a kosár', rect(38, 82, 24, 16)), part('a ballon', blob(50, 2, 86, 22, 84, 52, 60, 76, 40, 76, 16, 52, 14, 22))),
    pic('pear', 'Egy körte', part('a levél', ell(64, 10, 13, 7, -30)), part('a körte', blob(50, 14, 62, 30, 66, 52, 82, 76, 66, 96, 34, 96, 18, 76, 34, 52, 38, 30))),
    pic('tent', 'Egy sátor', part('a bejárat', poly(50, 40, 64, 94, 36, 94)), part('a sátor', poly(50, 8, 94, 94, 6, 94))),

    // ----- three to five parts -----
    pic(
      'tree',
      'Egy almafa',
      part('a bal alma', circ(34, 36, 6)),
      part('a jobb alma', circ(64, 26, 6)),
      part('a középső alma', circ(56, 52, 6)),
      part('a lombja', blob(50, 4, 82, 16, 92, 44, 74, 66, 26, 66, 8, 44, 18, 16)),
      part('a törzse', poly(42, 60, 58, 60, 62, 96, 38, 96))
    ),
    pic(
      'boat',
      'Egy vitorlás',
      part('a zászló', poly(52, 4, 66, 9, 52, 14)),
      part('a nagy vitorla', poly(48, 14, 48, 64, 12, 64)),
      part('a kis vitorla', poly(54, 22, 54, 64, 82, 64)),
      part('a hajótest', poly(6, 70, 94, 70, 80, 92, 20, 92))
    ),
    pic(
      'car',
      'Egy kisautó',
      part('a hátsó kerék', circ(28, 74, 11)),
      part('az első kerék', circ(74, 74, 11)),
      part('az ablak', poly(38, 30, 60, 30, 70, 46, 30, 46)),
      part('az autó', poly(8, 50, 22, 50, 32, 24, 64, 24, 78, 50, 94, 54, 94, 74, 6, 74))
    ),
    pic(
      'snowman',
      'Egy hóember',
      part('a kalap', poly(36, 4, 64, 4, 64, 20, 72, 20, 72, 26, 28, 26, 28, 20, 36, 20)),
      part('a feje', circ(50, 36, 13)),
      part('a pocakja', circ(50, 60, 17)),
      part('az alja', ell(50, 84, 24, 14))
    ),
    pic(
      'spotty',
      'Egy pöttyös gomba',
      part('a bal pötty', circ(26, 36, 7)),
      part('a középső pötty', circ(50, 22, 7)),
      part('a jobb pötty', circ(74, 36, 7)),
      part('a kalap', blob(6, 52, 18, 20, 50, 8, 82, 20, 94, 52, 50, 56)),
      part('a tönk', blob(36, 52, 64, 52, 66, 94, 34, 94))
    ),
    pic(
      'cake',
      'Egy torta',
      part('a láng', ell(50, 8, 5, 8)),
      part('a gyertya', rect(46, 16, 8, 18)),
      part('a hab', blob(16, 36, 50, 32, 84, 36, 84, 46, 50, 50, 16, 46)),
      part('a felső szint', rect(18, 40, 64, 22)),
      part('az alsó szint', rect(8, 62, 84, 32))
    ),
    pic(
      'kite',
      'Egy sárkány',
      part('a bal felső lap', poly(50, 4, 50, 40, 22, 40)),
      part('a jobb felső lap', poly(50, 4, 78, 40, 50, 40)),
      part('a bal alsó lap', poly(22, 40, 50, 40, 50, 84)),
      part('a jobb alsó lap', poly(50, 40, 78, 40, 50, 84)),
      part('a masni', circ(50, 92, 6))
    ),

    // ----- five to seven small parts -----
    pic(
      'flower',
      'Egy virág',
      part('a virág közepe', circ(50, 30, 10)),
      part('a felső szirom', circ(50, 12, 10)),
      part('a jobb szirom', circ(67, 25, 10)),
      part('a jobb alsó szirom', circ(61, 45, 10)),
      part('a bal alsó szirom', circ(39, 45, 10)),
      part('a bal szirom', circ(33, 25, 10)),
      part('a levél', ell(64, 76, 14, 7, -30)),
      part('a szár', rect(46, 54, 8, 44))
    ),
    pic(
      'ladybird',
      'Egy katica',
      part('a bal felső pötty', circ(34, 50, 6)),
      part('a jobb felső pötty', circ(66, 50, 6)),
      part('a bal alsó pötty', circ(32, 74, 6)),
      part('a jobb alsó pötty', circ(68, 74, 6)),
      part('a feje', slice(50, 30, 18, 16, 180, 360)),
      part('a bal szárny', [...slice(50, 62, 36, 34, 90, 270)]),
      part('a jobb szárny', [...slice(50, 62, 36, 34, -90, 90)])
    ),
    pic(
      'rocket',
      'Egy rakéta',
      part('az ablak', circ(50, 40, 8)),
      part('az orra', poly(50, 2, 64, 22, 36, 22)),
      part('a teste', rect(36, 22, 28, 52)),
      part('a bal szárny', poly(36, 52, 36, 74, 20, 82)),
      part('a jobb szárny', poly(64, 52, 64, 74, 80, 82)),
      part('a láng', poly(40, 74, 60, 74, 56, 88, 50, 98, 44, 88))
    ),
    pic(
      'castle',
      'Egy vár',
      part('a zászló', poly(50, 0, 72, 8, 50, 16)),
      part('a kapu', [...slice(50, 76, 10, 10, 180, 360), p(60, 96), p(40, 96)]),
      part('a bal torony', poly(6, 30, 12, 30, 12, 24, 18, 24, 18, 30, 24, 30, 24, 96, 6, 96)),
      part('a jobb torony', poly(76, 30, 82, 30, 82, 24, 88, 24, 88, 30, 94, 30, 94, 96, 76, 96)),
      part('a középső torony', poly(40, 14, 60, 14, 60, 50, 40, 50)),
      part('a fal', rect(24, 50, 52, 46))
    ),
    pic(
      'owl',
      'Egy bagoly',
      part('a bal szem', circ(38, 30, 9)),
      part('a jobb szem', circ(62, 30, 9)),
      part('a csőre', poly(43, 40, 57, 40, 50, 53)),
      part('a pocakja', ell(50, 66, 16, 20)),
      part('a bal szárny', ell(20, 62, 8, 22, 15)),
      part('a jobb szárny', ell(80, 62, 8, 22, -15)),
      part('a teste', blob(50, 10, 66, 6, 80, 22, 80, 60, 70, 90, 30, 90, 20, 60, 20, 22, 34, 6))
    ),
    pic(
      'snail',
      'Egy csiga',
      part('a ház közepe', circ(58, 44, 8)),
      part('a ház belseje', circ(58, 44, 19)),
      part('a háza', circ(58, 44, 30)),
      part('a bal szarva', ell(10, 40, 5, 11, -20)),
      part('a jobb szarva', ell(22, 38, 5, 11, 15)),
      part('a teste', blob(6, 60, 16, 52, 30, 72, 70, 76, 96, 82, 90, 92, 30, 92, 8, 82))
    ),
    pic(
      'robot',
      'Egy robot',
      part('a bal szeme', circ(40, 22, 6)),
      part('a jobb szeme', circ(60, 22, 6)),
      part('a feje', rect(30, 8, 40, 26)),
      part('a gomb', circ(50, 54, 7)),
      part('a teste', rect(26, 38, 48, 38)),
      part('a bal karja', rect(10, 42, 14, 28)),
      part('a jobb karja', rect(76, 42, 14, 28)),
      part('a bal lába', rect(32, 78, 14, 20)),
      part('a jobb lába', rect(54, 78, 14, 20))
    ),

    // ----- eight or more small parts -----
    pic(
      'butterfly',
      'Egy pillangó',
      part('a bal felső pötty', circ(26, 28, 6)),
      part('a jobb felső pötty', circ(74, 28, 6)),
      part('a bal alsó pötty', circ(30, 70, 5)),
      part('a jobb alsó pötty', circ(70, 70, 5)),
      part('a teste', ell(50, 50, 5, 32)),
      part('a bal felső szárny', blob(46, 44, 30, 8, 8, 14, 8, 38, 26, 50)),
      part('a jobb felső szárny', blob(54, 44, 70, 8, 92, 14, 92, 38, 74, 50)),
      part('a bal alsó szárny', blob(46, 56, 24, 56, 12, 74, 22, 90, 42, 82)),
      part('a jobb alsó szárny', blob(54, 56, 76, 56, 88, 74, 78, 90, 58, 82))
    ),
    pic(
      'train',
      'Egy mozdony',
      part('az ablak', rect(62, 26, 16, 14)),
      part('a hátsó kerék', circ(74, 84, 10)),
      part('a középső kerék', circ(46, 84, 10)),
      part('az első kerék', circ(20, 84, 10)),
      part('a füst', blob(12, 6, 26, 2, 34, 10, 26, 16, 14, 14)),
      part('a kémény', rect(16, 22, 12, 22)),
      part('a tető', rect(54, 12, 32, 8)),
      part('a fülke', rect(58, 20, 24, 54)),
      part('a kazán', rect(8, 44, 50, 30))
    ),
    pic(
      'turtle',
      'Egy teknős',
      part('a középső folt', poly(50, 30, 60, 38, 56, 50, 44, 50, 40, 38)),
      part('a bal folt', circ(28, 50, 7)),
      part('a jobb folt', circ(72, 50, 7)),
      part('a teknője', slice(50, 62, 40, 38, 180, 360)),
      part('a feje', circ(92, 58, 8)),
      part('a bal első lába', ell(28, 70, 7, 10)),
      part('a jobb első lába', ell(72, 70, 7, 10)),
      part('a hasa', rect(10, 60, 80, 8))
    ),
    pic(
      'cat',
      'Egy cica',
      part('a bal szeme', ell(40, 28, 5.5, 6.5)),
      part('a jobb szeme', ell(60, 28, 5.5, 6.5)),
      part('az orra', poly(44, 35, 56, 35, 50, 44)),
      part('a bal füle', poly(30, 6, 42, 16, 30, 22)),
      part('a jobb füle', poly(70, 6, 58, 16, 70, 22)),
      part('a feje', ell(50, 30, 22, 18)),
      part('a pocakja', ell(50, 72, 12, 16)),
      part('a teste', ell(50, 72, 24, 24)),
      part('a farka', blob(72, 86, 90, 80, 96, 60, 90, 56, 86, 72, 70, 78))
    ),
    pic(
      'village',
      'Egy kis falu',
      part('a nap', circ(86, 12, 9)),
      part('a bal ajtó', rect(16, 72, 10, 22)),
      part('a bal ablak', rect(30, 64, 10, 10)),
      part('a bal fal', rect(8, 56, 38, 38)),
      part('a bal tető', poly(4, 58, 27, 34, 50, 58)),
      part('a jobb ajtó', rect(70, 76, 10, 18)),
      part('a jobb ablak', rect(58, 66, 10, 10)),
      part('a jobb fal', rect(54, 60, 36, 34)),
      part('a jobb tető', poly(50, 62, 72, 40, 94, 62))
    ),
    pic(
      'clown',
      'Egy bohóc',
      part('a pompon', circ(50, 6, 6)),
      part('a bal szeme', circ(40, 44, 5)),
      part('a jobb szeme', circ(60, 44, 5)),
      part('az orra', circ(50, 54, 6)),
      part('a szája', slice(50, 62, 14, 8, 0, 180)),
      part('a kalapja', poly(50, 10, 64, 32, 36, 32)),
      part('az arca', circ(50, 52, 20)),
      part('a bal haja', circ(24, 46, 9)),
      part('a jobb haja', circ(76, 46, 9)),
      part('a gallérja', blob(20, 76, 50, 70, 80, 76, 72, 94, 50, 88, 28, 94))
    ),
    pic(
      'peacock',
      'Egy páva',
      part('a feje', circ(50, 40, 7)),
      part('a teste', ell(50, 64, 10, 20)),
      part('a bal lába', rect(40, 82, 7, 14)),
      part('a jobb lába', rect(53, 82, 7, 14)),
      part('a középső toll', ell(50, 18, 9, 14)),
      part('a bal felső toll', ell(28, 26, 9, 14, -40)),
      part('a jobb felső toll', ell(72, 26, 9, 14, 40)),
      part('a bal alsó toll', ell(16, 50, 9, 14, -75)),
      part('a jobb alsó toll', ell(84, 50, 9, 14, 75)),
      part('a farka', slice(50, 64, 46, 50, 180, 360))
    )
  ].map((x) => [x.id, x])
);

// ---------- a round ----------

/** The picture's box on the board: 500 × 500, at the left; the crayons stand on the right. */
export const PIC_SIZE = 5;
export const PIC_X = 70;
export const PIC_Y = (BOARD_H - 100 * PIC_SIZE) / 2;
/** Where the crayon box stands. */
export const CRAYONS_X = 640;

export const toBoard = (q: Pt): Pt => p(PIC_X + q.x * PIC_SIZE, PIC_Y + q.y * PIC_SIZE);

export interface BoardPart {
  name: string;
  pts: Pt[];
  /** SVG path data, closed. */
  d: string;
}

export interface ColourRound {
  picture: ColourPicture;
  parts: BoardPart[];
  brush: number;
  need: number;
  patch: number;
}

export function buildColour(level: number, round: number): ColourRound {
  const lv = COLOUR_LEVELS[level];
  const lap = Math.floor(round / lv.pictures.length);
  const order = lv.pictures.map((id, i) => ({ id, k: rng(lap * 29 + i + level * 211)() })).sort((a, b) => a.k - b.k);
  const picture = COLOUR_PICTURES[order[round % lv.pictures.length].id];
  const parts = picture.parts.map((pt) => {
    const pts = pt.shape.map(toBoard);
    return { name: pt.name, pts, d: pathData(pts) + 'Z' };
  });
  return { picture, parts, brush: lv.brush, need: lv.need, patch: lv.patch };
}

// ---------- which part a point is in ----------

function inPolygon(pts: Pt[], q: Pt): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** The part a point is in (the first one listed that holds it), or -1 outside the picture. */
export function partAt(parts: { pts: Pt[] }[], q: Pt): number {
  return parts.findIndex((pt) => inPolygon(pt.pts, q));
}

/**
 * Whether a crayon point counts as inside its stroke's part: in it, or touching its line, so the crayon's middle
 * may stray up to `slack` past the line the way a real crayon's edge runs along it.
 */
export function inside(parts: { pts: Pt[] }[], home: number, q: Pt, slack: number): boolean {
  if (partAt(parts, q) === home) return true;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    if (partAt(parts, p(q.x + slack * Math.cos(a), q.y + slack * Math.sin(a))) === home) return true;
  }
  return false;
}

// ---------- how much is coloured ----------

/** The grid every part's colouring is counted on, in board units. */
export const CELL = 6;

export interface Coverage {
  cols: number;
  rows: number;
  /** For each cell of the picture's box, the part its middle is in (-1 outside). */
  cell: Int16Array;
  /** Cells in each part. */
  total: number[];
}

export function coverageGrid(parts: { pts: Pt[] }[]): Coverage {
  const cols = Math.ceil((100 * PIC_SIZE) / CELL);
  const rows = cols;
  const cell = new Int16Array(cols * rows).fill(-1);
  const total = parts.map(() => 0);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = partAt(parts, p(PIC_X + (i + 0.5) * CELL, PIC_Y + (j + 0.5) * CELL));
      cell[j * cols + i] = k;
      if (k >= 0) total[k]++;
    }
  }
  return { cols, rows, cell, total };
}

/**
 * Marks the cells under a crayon point as coloured; returns how many new cells of each part it coloured. With `only`,
 * just that part's cells count: colour spilled over a neighbour does not colour the neighbour in.
 */
export function colourAt(cov: Coverage, done: Uint8Array, q: Pt, brush: number, only?: number): Map<number, number> {
  const out = new Map<number, number>();
  const i0 = Math.max(0, Math.floor((q.x - brush - PIC_X) / CELL));
  const i1 = Math.min(cov.cols - 1, Math.floor((q.x + brush - PIC_X) / CELL));
  const j0 = Math.max(0, Math.floor((q.y - brush - PIC_Y) / CELL));
  const j1 = Math.min(cov.rows - 1, Math.floor((q.y + brush - PIC_Y) / CELL));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const k = j * cov.cols + i;
      if (done[k] || cov.cell[k] < 0 || (only !== undefined && cov.cell[k] !== only)) continue;
      const cx = PIC_X + (i + 0.5) * CELL;
      const cy = PIC_Y + (j + 0.5) * CELL;
      if (Math.hypot(cx - q.x, cy - q.y) > brush) continue;
      done[k] = 1;
      out.set(cov.cell[k], (out.get(cov.cell[k]) ?? 0) + 1);
    }
  }
  return out;
}

/** An uncoloured patch this many cells deep every way is a patch the eye sees: a part with one is not done yet (the levels from the second on). */
export const PATCH = 2;

/**
 * Whether a part is coloured in: most of it, and no white patch left in it. A patch is an uncoloured cell whose part's
 * cells all round it, `patch` cells every way (PATCH unless the level says otherwise), are uncoloured too; a sliver along the line, where the crayon's edge
 * already runs, is no patch. So a star's tip left white keeps the star waiting, however small a share of it that is.
 */
export function partDone(cov: Coverage, done: Uint8Array, part: number, coloured: number, need: number, depth = PATCH): boolean {
  if (coloured < need * cov.total[part]) return false;
  const { cols, rows, cell } = cov;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (cell[k] !== part || done[k]) continue;
      let patch = true;
      for (let dj = -depth; dj <= depth && patch; dj++) {
        for (let di = -depth; di <= depth && patch; di++) {
          const [x, y] = [i + di, j + dj];
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          const n = y * cols + x;
          if (cell[n] === part && done[n]) patch = false;
        }
      }
      if (patch) return false;
    }
  }
  return true;
}

/** The points a crayon passed between two reports, STEP apart, after `from` and ending at `to`. */
export function crayonSteps(from: Pt | null, to: Pt): Pt[] {
  if (!from) return [to];
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  if (d < STEP) return [];
  const n = Math.floor(d / STEP);
  return Array.from({ length: n }, (_, k) => p(from.x + ((to.x - from.x) * (k + 1)) / n, from.y + ((to.y - from.y) * (k + 1)) / n));
}

export { type ColourLevel, COLOUR_LEVELS };
