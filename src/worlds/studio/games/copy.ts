import { rng } from '../../../lib/rng';
import { arc, join, length, p, resample, type Pt } from './track';
import { type CopyLevel, COPY_LEVELS } from './levels';

// Formamásoló: Pötty shows a shape on a card, and the child draws the same shape on an empty sheet beside it, with no
// line to follow. Copying a shape, not tracing it, is what best foretells a child's handwriting, so this is the one
// Festőműhely game without a band: the drawing is moved and sized onto the model, then measured by how much of the
// model it covers and how much of it lies on the model. The shapes follow the order children copy them in: lines and
// the circle first, then the cross and the square, the slanted lines, the X and the triangle, then shapes built of
// those, and last the diamond, two rings overlapping and the star.
// Pure geometry, so it can be tested and shared with the paper sheet.

/** One shape: its strokes in a 100 × 100 box, in the order and the direction they are drawn. */
export interface CopyShape {
  id: string;
  /** "egy keresztet": what Pötty asks for. */
  ask: string;
  /** "Egy kereszt": what it is, said at the end. */
  name: string;
  strokes: Pt[][];
}

const line = (...xy: number[]): Pt[] => Array.from({ length: xy.length / 2 }, (_, i) => p(xy[i * 2], xy[i * 2 + 1]));

/** A five-pointed star in one stroke, from its top point. */
function pentagram(): Pt[] {
  const at = (k: number) => {
    const a = ((-90 + k * 72) * Math.PI) / 180;
    return p(50 + 46 * Math.cos(a), 54 + 46 * Math.sin(a));
  };
  return [0, 2, 4, 1, 3, 0].map(at);
}

/** A regular polygon in one stroke, from its top corner round to the left, closed. */
function polygon(n: number, r: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((-90 - (i * 360) / n) * Math.PI) / 180;
    return p(50 + r * Math.cos(a), 50 + r * Math.sin(a));
  });
}

/** A heart in one stroke, from the dip at its top. */
function heart(): Pt[] {
  return Array.from({ length: 49 }, (_, i) => {
    const t = (i / 48) * 2 * Math.PI;
    return p(50 + 2.7 * 16 * Math.sin(t) ** 3, 46 - 2.7 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)));
  });
}

const shape = (id: string, ask: string, name: string, ...strokes: Pt[][]): CopyShape => ({ id, ask, name, strokes });

export const COPY_SHAPES: Record<string, CopyShape> = Object.fromEntries(
  [
    shape('stand', 'egy álló vonalat', 'Egy álló vonal', line(50, 6, 50, 94)),
    shape('lie', 'egy fekvő vonalat', 'Egy fekvő vonal', line(6, 50, 94, 50)),
    // The circle as writing has it: from the top, round to the left.
    shape('circle', 'egy kört', 'Egy kör', arc(p(50, 50), 44, 44, -90, -450, 48)),
    shape('cross', 'egy keresztet', 'Egy kereszt', line(50, 6, 50, 94), line(6, 50, 94, 50)),
    shape('square', 'egy négyzetet', 'Egy négyzet', line(10, 10, 10, 90, 90, 90, 90, 10, 10, 10)),
    shape('slash', 'egy ferde vonalat', 'Egy ferde vonal', line(84, 8, 16, 92)),
    shape('backslash', 'egy ferde vonalat', 'Egy ferde vonal', line(16, 8, 84, 92)),
    shape('ex', 'egy ikszet', 'Egy iksz', line(14, 8, 86, 92), line(86, 8, 14, 92)),
    shape('triangle', 'egy háromszöget', 'Egy háromszög', line(50, 8, 8, 90, 92, 90, 50, 8)),
    shape('house', 'egy házikót', 'Egy házikó', line(16, 46, 16, 94, 84, 94, 84, 46, 16, 46), line(16, 46, 50, 6, 84, 46)),
    shape('arrow', 'egy nyilat', 'Egy nyíl', line(6, 50, 92, 50), line(62, 20, 92, 50, 62, 80)),
    shape('flag', 'egy zászlót', 'Egy zászló', line(26, 94, 26, 6), line(26, 8, 82, 28, 26, 48)),
    shape('diamond', 'egy rombuszt', 'Egy rombusz', line(50, 6, 14, 50, 50, 94, 86, 50, 50, 6)),
    shape('star', 'egy csillagot', 'Egy csillag', pentagram()),
    shape('parallel', 'két álló vonalat', 'Két álló vonal', line(34, 6, 34, 94), line(66, 6, 66, 94)),
    shape('corner', 'egy sarkot', 'Egy sarok', line(20, 6, 20, 90, 92, 90)),
    shape('tee', 'egy T betűt', 'Egy T betű', line(8, 10, 92, 10), line(50, 10, 50, 94)),
    shape('rect', 'egy téglalapot', 'Egy téglalap', line(6, 26, 6, 74, 94, 74, 94, 26, 6, 26)),
    shape('ushape', 'egy U betűt', 'Egy U betű', join(line(14, 8, 14, 58), arc(p(50, 58), 36, 36, 180, 0, 24), line(86, 58, 86, 8))),
    shape('roof', 'egy tetőt', 'Egy tető', line(8, 80, 50, 14, 92, 80)),
    shape('vee', 'egy V betűt', 'Egy V betű', line(8, 14, 50, 86, 92, 14)),
    shape('zig', 'egy cikcakkot', 'Egy cikcakk', line(6, 78, 28, 22, 50, 78, 72, 22, 94, 78)),
    shape('pine', 'egy fenyőfát', 'Egy fenyőfa', line(50, 6, 14, 72, 86, 72, 50, 6), line(50, 72, 50, 94)),
    shape('lollipop', 'egy nyalókát', 'Egy nyalóka', arc(p(50, 32), 26, 26, -90, -450, 40), line(50, 58, 50, 96)),
    shape('boxx', 'egy ikszes négyzetet', 'Egy ikszes négyzet', line(10, 10, 10, 90, 90, 90, 90, 10, 10, 10), line(10, 10, 90, 90), line(90, 10, 10, 90)),
    shape('stairs', 'egy lépcsőt', 'Egy lépcső', line(8, 92, 8, 72, 30, 72, 30, 50, 52, 50, 52, 28, 74, 28, 74, 8, 94, 8)),
    shape('hexagon', 'egy hatszöget', 'Egy hatszög', polygon(6, 46)),
    shape('kite', 'egy sárkányt', 'Egy sárkány', line(50, 4, 16, 38, 50, 96, 84, 38, 50, 4), line(50, 4, 50, 96), line(16, 38, 84, 38)),
    shape('heart', 'egy szívet', 'Egy szív', heart()),
    shape('window', 'egy ablakot', 'Egy ablak', line(10, 10, 10, 90, 90, 90, 90, 10, 10, 10), line(50, 10, 50, 90), line(10, 50, 90, 50)),
    shape('envelope', 'egy borítékot', 'Egy boríték', line(8, 20, 8, 80, 92, 80, 92, 20, 8, 20), line(8, 20, 50, 56, 92, 20)),
    // Two rings that overlap, each drawn from the top round to the left.
    shape('rings', 'két karikát', 'Két karika', arc(p(34, 50), 28, 28, -90, -450, 40), arc(p(66, 50), 28, 28, -90, -450, 40))
  ].map((s) => [s.id, s])
);

// ---------- the board ----------

/** The model card on the left, and the shape's 100 × 100 box on it. */
export const CARD = { x: 40, y: 60, w: 360, h: 360 };
export const MODEL = { x: CARD.x + 30, y: CARD.y + 30, size: 3 };
/** The empty sheet on the right, where the child draws. */
export const PAD = { x: 440, y: 20, w: 520, h: 520 };
/** The buttons under the model card, off the sheet so a line never runs under them: the eraser, and the "done" tick. */
export const BUTTON_R = 40;
export const ERASER = p(CARD.x + 70, CARD.y + CARD.h + 64);
export const TICK = p(CARD.x + CARD.w - 70, CARD.y + CARD.h + 64);

/** A point of the shape's box on the model card. */
export const onCard = (q: Pt): Pt => p(MODEL.x + q.x * MODEL.size, MODEL.y + q.y * MODEL.size);

export interface CopyRound {
  shape: CopyShape;
  /** How far, in the shape's box, the drawing may lie from the model and still be on it. */
  tol: number;
}

/** Shapes one visit (one day) practises on a level: a few, again and again, rather than each once; another day, others. */
export const VISIT_SHAPES = 3;

/** A day ("2026-12-13") as a number, to pick that day's shapes by. */
function dayNumber(day: string): number {
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) % 1_000_003;
  return h;
}

/** The shapes a visit on this level practises: VISIT_SHAPES of them, picked by the day; all of them without a day. */
export function visitShapes(level: number, day?: string): string[] {
  const all = COPY_LEVELS[level].shapes;
  if (day === undefined || all.length <= VISIT_SHAPES) return all;
  const r = rng(dayNumber(day) * 7 + level * 101 + 3);
  return all
    .map((id) => ({ id, k: r() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, VISIT_SHAPES)
    .map((x) => x.id);
}

/** The round's shape: the level's shapes in a shuffled turn (the visit's few, given the day; the paper sheets give none). */
export function buildCopy(level: number, round: number, day?: string): CopyRound {
  const lv = COPY_LEVELS[level];
  const shapes = visitShapes(level, day);
  const lap = Math.floor(round / shapes.length);
  const order = shapes.map((id, i) => ({ id, k: rng(lap * 37 + i + level * 307)() })).sort((a, b) => a.k - b.k);
  return { shape: COPY_SHAPES[order[round % shapes.length].id], tol: lv.tol };
}

// ---------- measuring a copy ----------

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function box(pts: Pt[]): Box {
  return pts.reduce((b, q) => ({ x0: Math.min(b.x0, q.x), y0: Math.min(b.y0, q.y), x1: Math.max(b.x1, q.x), y1: Math.max(b.y1, q.y) }), {
    x0: Infinity,
    y0: Infinity,
    x1: -Infinity,
    y1: -Infinity
  });
}

/** A drawing smaller than this across (board units) is too small to read as a shape. */
export const MIN_SIZE = 90;

/**
 * How much a copy may be stretched one way more than the other, each way, to lie on the model: an envelope drawn a
 * little flatter is still an envelope (at 5–7 the shape counts, not its exact proportions). Beyond, it stays as drawn.
 */
const STRETCH = 1.1;
/** What proportions further off than STRETCH allows cost the match, per unit of ratio, at most PROPORTION_MAX: a square drawn twice as wide is a rectangle. */
const PROPORTION_COST = 0.8;
const PROPORTION_MAX = 0.5;
/** A box narrower than this share of its length is a line: it is sized by its length alone. */
const LINE_LIKE = 0.25;

/**
 * Moves and sizes a drawing onto the model: the middle of its box onto the middle of the model's, each side towards
 * the model's, but never stretched one way more than STRETCH beyond the other (a square drawn very tall stays tall).
 * Gives the moving `to` and `back`, the way back to the board for drawing the model over the child's copy.
 */
export function fitOnto(drawing: Pt[], model: Pt[], stretch = true): { to: (q: Pt) => Pt; back: (q: Pt) => Pt; misfit: number } {
  const d = box(drawing);
  const m = box(model);
  const [dw, dh, mw, mh] = [d.x1 - d.x0, d.y1 - d.y0, m.x1 - m.x0, m.y1 - m.y0];
  const even = Math.max(mw, mh) / Math.max(1e-6, dw, dh);
  const thin = (w: number, h: number) => Math.min(w, h) < LINE_LIKE * Math.max(w, h);
  let [sx, sy] = [even, even];
  // How far the proportions stay off once stretched as far as allowed: 1 is a fit.
  let misfit = 1;
  if (!thin(dw, dh) && !thin(mw, mh)) {
    const g = Math.sqrt((mw / dw) * (mh / dh));
    const allowed = stretch ? STRETCH : 1;
    const clamp = (v: number) => Math.max(g / allowed, Math.min(g * allowed, v));
    [sx, sy] = [clamp(mw / dw), clamp(mh / dh)];
    const ratio = mw / mh / (dw / dh);
    misfit = Math.max(ratio, 1 / ratio) / (allowed * allowed);
  }
  const [dcx, dcy, mcx, mcy] = [(d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, (m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2];
  return {
    to: (q) => p((q.x - dcx) * sx + mcx, (q.y - dcy) * sy + mcy),
    back: (q) => p((q.x - mcx) / sx + dcx, (q.y - mcy) / sy + dcy),
    misfit
  };
}

/** A single straight line is judged by its slant alone: it is never stretched, which would turn it. */
export const stretches = (shape: CopyShape) => !(shape.strokes.length === 1 && shape.strokes[0].length === 2);

/** A turn sharper than this, in degrees, is a corner of the shape. */
const CORNER_TURN = 35;
/** A corner counts as drawn when the copy comes this close to it, as a share of `tol`: a circle for a square misses all four. */
const CORNER_TOL = 0.7;
/** How much the corners weigh in the match: a copy with none of them keeps this share of its match. */
const CORNERLESS = 0.6;

/** The points that make a shape what it is: every stroke's ends, and its corners. */
export function keyPoints(shape: CopyShape): Pt[] {
  return shape.strokes.flatMap((st) => {
    const turns = st.slice(1, -1).filter((q, i) => {
      const [a, b] = [st[i], st[i + 2]];
      const t = Math.abs(Math.atan2(b.y - q.y, b.x - q.x) - Math.atan2(q.y - a.y, q.x - a.x)) * (180 / Math.PI);
      return Math.min(t, 360 - t) > CORNER_TURN;
    });
    return [st[0], ...turns, st[st.length - 1]];
  });
}

export interface CopyScore {
  /** The share of the model that the drawing covers, 0 … 1, and the least any one of its strokes is covered. */
  cover: number;
  leastStroke: number;
  /** The share of the drawing that lies on the model, 0 … 1. */
  onModel: number;
  /** The share of the model's ends and corners the drawing reaches, 0 … 1. */
  corners: number;
  /** The turn, in degrees, that laid the copy best on the model (a slightly tilted copy is turned back first). */
  turn: number;
  /** The measure of the copy: the lower of `cover` and `onModel`, less for corners missed and for the tilt. */
  match: number;
}

/**
 * A copy tilted this far from the model, in degrees, is still the same shape: at 5–7 a slanted line drawn a little
 * steeper is a slanted line. Turned further, it is another shape (a cross turned 45° is an X).
 */
export const MAX_TILT = 20;
/** A piece of the copy lies on the model only where it also runs along it: within this many degrees of the model's line. */
const ALONG = 30;
/** Lines turned this far from the model's on average cost SLANT_COST of the match; less turned, less. */
const SLANT_FULL = 25;
const SLANT_COST = 0.35;
/** The copy's way and length are read over this many of its points (STEP apart), to see past a shaky hand's jitter. */
const INK_SPAN = 4;
/** A copy may have this much more line than the model before the extra counts (a corner gone over twice, a wobble). */
const EXTRA_FREE = 1.25;

/** The undirected angle between two headings, 0 … 90 degrees. */
function apart(a: number, b: number): number {
  const d = Math.abs(a - b) % 180;
  return Math.min(d, 180 - d);
}

/** The way a line runs at a point, over `span` points either side, so a shaky hand's jitter does not turn it. */
const headingAt = (pts: Pt[], i: number, span = 1): number => {
  const [a, b] = [pts[Math.max(0, i - span)], pts[Math.min(pts.length - 1, i + span)]];
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
};

/** What the full tilt costs the match: a copy at MAX_TILT keeps this much less of it, so a tilted copy earns two stars, not three. */
const TILT_COST = 0.3;

const turnAbout = (c: Pt, deg: number) => {
  const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  return (q: Pt) => p(c.x + (q.x - c.x) * cos - (q.y - c.y) * sin, c.y + (q.x - c.x) * sin + (q.y - c.y) * cos);
};

const middle = (pts: Pt[]): Pt => {
  const b = box(pts);
  return p((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
};

/** The way from the copy (board units) to the model's box and back, turned by `turn` degrees about the copy's middle. */
export function copyFit(ink: Pt[], model: Pt[], turn: number, stretch = true): { to: (q: Pt) => Pt; back: (q: Pt) => Pt; misfit: number } {
  const c = middle(ink);
  const [rot, unrot] = [turnAbout(c, turn), turnAbout(c, -turn)];
  const fit = fitOnto(ink.map(rot), model, stretch);
  return { to: (q) => fit.to(rot(q)), back: (q) => unrot(fit.back(q)), misfit: fit.misfit };
}

/** How well a drawing (its strokes, board units) copies the shape, with `tol` slack in the shape's box. */
export function scoreCopy(shape: CopyShape, drawing: Pt[][], tol: number): CopyScore {
  const lines = drawing.map((s) => resample(s)).filter((s) => s.length > 0);
  const ink = lines.flat();
  const strokes = shape.strokes.map((s) => resample(s, 2));
  if (ink.length < 2) return { cover: 0, leastStroke: 0, onModel: 0, corners: 0, turn: 0, match: 0 };
  const model = strokes.flat();
  const keys = keyPoints(shape);
  const modelLength = shape.strokes.reduce((n, s) => n + length(s), 0);
  let best: CopyScore | null = null;
  for (let turn = -MAX_TILT; turn <= MAX_TILT; turn += 5) {
    const { to, misfit } = copyFit(ink, model, turn, stretches(shape));
    const sc = scoreAt(strokes, keys, modelLength, lines.map((l) => l.map(to)), tol, turn, misfit);
    if (!best || sc.match > best.match) best = sc;
  }
  return best!;
}

/** The measure of a copy already laid on the model's box (`moved`, stroke by stroke). */
function scoreAt(strokes: Pt[][], keys: Pt[], modelLength: number, moved: Pt[][], tol: number, turn: number, misfit: number): CopyScore {
  const model = strokes.flat();
  const all = moved.flat();
  const near = (q: Pt) => all.some((m) => Math.hypot(m.x - q.x, m.y - q.y) <= tol);
  const covered = strokes.map((s) => s.filter(near).length / s.length);
  const cover = strokes.reduce((n, s, i) => n + covered[i] * s.length, 0) / model.length;
  // A point of the copy is on the model where a stretch of the model near it runs the same way, or at an end or a
  // corner, where the way turns: a line merely crossing a dense shape, like a star, is not on it.
  // Each point's turn from the model's way where it lies on it (null off the model; 0 at an end or a corner).
  const devs = moved.flatMap((line) =>
    line.map((q, i): number | null => {
      if (keys.some((c) => Math.hypot(c.x - q.x, c.y - q.y) <= tol)) return 0;
      const h = line.length < 3 ? null : headingAt(line, i, INK_SPAN);
      let dev: number | null = null;
      for (const st of strokes)
        st.forEach((m, j) => {
          if (Math.hypot(m.x - q.x, m.y - q.y) > tol) return;
          const d = h === null ? 0 : apart(h, headingAt(st, j));
          if (d <= ALONG && (dev === null || d < dev)) dev = d;
        });
      return dev;
    })
  );
  const onPts = devs.filter((d): d is number => d !== null);
  const onModel = onPts.length / all.length;
  // How far the copy's lines turn from the model's on average: a slant drawn steeper fits the tolerance, but not exactly.
  const meanDev = onPts.length ? onPts.reduce((n, d) => n + d, 0) / onPts.length : 0;
  const slantCost = SLANT_COST * Math.min(1, meanDev / SLANT_FULL);
  const corners = keys.filter((c) => all.some((m) => Math.hypot(m.x - c.x, m.y - c.y) <= tol * CORNER_TOL)).length / keys.length;
  // Much more line than the model has: extra strokes, or a shape gone over again and again.
  const extra = moved.reduce((n, l) => n + length(l.filter((_, i) => i % INK_SPAN === 0 || i === l.length - 1)), 0) / Math.max(1, modelLength);
  const extraCost = Math.max(0, Math.min(1, extra - EXTRA_FREE));
  const match = Math.min(cover, onModel) * (CORNERLESS + (1 - CORNERLESS) * corners) * (1 - (TILT_COST * Math.abs(turn)) / MAX_TILT) * (1 - extraCost) * (1 - slantCost) * (1 - Math.min(PROPORTION_MAX, PROPORTION_COST * (misfit - 1)));
  return { cover, leastStroke: Math.min(...covered), onModel, corners, turn, match };
}

/** A copy is far enough along to be judged once every stroke of the model is at least this much there. */
export const STROKE_THERE = 0.4;
/** A copy this close is one done without help, and the second star; the third is a near match. */
export const COPY_STEADY = 0.65;
export const COPY_NEAT = 0.85;

/** What a copy still needs before it is judged: nothing, more size, or a missing part. */
export function copyReady(drawing: Pt[][], score: CopyScore): 'ok' | 'small' | 'missing' {
  const ink = drawing.flat();
  if (ink.length < 2) return 'missing';
  const b = box(ink);
  if (Math.max(b.x1 - b.x0, b.y1 - b.y0) < MIN_SIZE) return 'small';
  return score.leastStroke < STROKE_THERE ? 'missing' : 'ok';
}

export function copyStars(match: number): 1 | 2 | 3 {
  return match >= COPY_NEAT ? 3 : match >= COPY_STEADY ? 2 : 1;
}

/** A copy needed help when the child asked to be shown how, or when it came out far from the model. */
export function copyHelped(match: number, asked: boolean): boolean {
  return asked || match < COPY_STEADY;
}

export { type CopyLevel, COPY_LEVELS };
