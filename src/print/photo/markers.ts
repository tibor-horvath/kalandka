import { evenLight, type Gray } from './image';
import type { P } from './homography';

// The corner marks on a task that can be checked from a photo: four solid black squares at the board's corners, so
// the task can be found and straightened in a photo of the page. Nothing else on a sheet is a solid square that big:
// the QR code's squares are hollow or far smaller, dots are round, and pencil lines are thin.

/** A corner mark's side and how far its middle sits in from the board's edges, in board units. */
export const MARK_SIZE = 36;
export const MARK_INSET = 28;

/** The marks' middles on a board: top left, top right, bottom left, bottom right. */
export function markCenters(w: number, h: number): P[] {
  const a = MARK_INSET;
  return [
    { x: a, y: a },
    { x: w - a, y: a },
    { x: a, y: h - a },
    { x: w - a, y: h - a }
  ];
}

export interface Blob {
  x: number;
  y: number;
  area: number;
}

/**
 * The solid dark squares in a photo: dark against the paper around them and square in shape, however the photo is
 * turned. Tiny specks are left out.
 */
export function findSquares(photo: Gray): Blob[] {
  // Blocks several marks wide, so a mark never fills one and darkens its own paper level.
  const even = evenLight(photo, Math.max(24, Math.round(Math.min(photo.w, photo.h) / 10)));
  const { w, h } = even;
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < dark.length; i++) dark[i] = even.data[i] < 0.45 ? 1 : 0;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const out: Blob[] = [];
  const minArea = Math.max(12, (w * h) / 40000);
  const pixels: number[] = [];
  for (let start = 0; start < dark.length; start++) {
    if (!dark[start] || seen[start]) continue;
    seen[start] = 1;
    stack.push(start);
    pixels.length = 0;
    let sx = 0;
    let sy = 0;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      pixels.push(i);
      sx += x;
      sy += (i - x) / w;
      const left = x > 0 ? i - 1 : -1;
      const right = x < w - 1 ? i + 1 : -1;
      for (const j of [left, right, i - w, i + w]) {
        if (j < 0 || j >= dark.length || seen[j] || !dark[j]) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    const area = pixels.length;
    if (area < minArea) continue;
    const cx = sx / area;
    const cy = sy / area;
    let far = 0;
    for (const i of pixels) {
      const x = i % w;
      far = Math.max(far, (x - cx) ** 2 + ((i - x) / w - cy) ** 2);
    }
    // Area over the squared reach from the middle: 2 for a square however it is turned, about 3.1 for a dot, and
    // far less for a ring, a digit or a pencil line. A photo's blur rounds a mark's corners, which shortens its reach:
    // a mark some 20 pixels wide in a slightly soft photo comes to 2.4–2.7, so only what is nearly round is left out.
    const solid = area / Math.max(1, far + 0.5);
    if (solid < 1.55 || solid > 2.85) continue;
    out.push({ x: cx, y: cy, area });
  }
  return out;
}

/** The `count` marks among the squares found: the biggest ones of about one size (a QR code's small squares stay out). */
export function pickMarks(blobs: Blob[], count: number): Blob[] | null {
  if (blobs.length < count) return null;
  const big = [...blobs].sort((a, b) => b.area - a.area);
  const median = big[Math.floor((count - 1) / 2)].area;
  const alike = big.filter((b) => b.area > median * 0.4 && b.area < median * 2.5);
  return alike.length >= count ? alike.slice(0, count) : null;
}

/** A point turned by a quarter turn `turns` times, around the origin. */
function turn(p: P, turns: number): P {
  switch (((turns % 4) + 4) % 4) {
    case 1:
      return { x: -p.y, y: p.x };
    case 2:
      return { x: -p.x, y: -p.y };
    case 3:
      return { x: p.y, y: -p.x };
    default:
      return p;
  }
}

/** The page's tilt: the usual direction from a mark to its nearest neighbour lying roughly sideways of it. */
function tilt(ps: P[]): number {
  const angles: number[] = [];
  for (const a of ps) {
    let best: P | null = null;
    let bestD = Infinity;
    for (const b of ps) {
      if (b === a) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx <= 0 || Math.abs(dy) > dx * 0.45) continue;
      const d = dx * dx + dy * dy;
      if (d < bestD) [best, bestD] = [b, d];
    }
    if (best) angles.push(Math.atan2(best.y - a.y, best.x - a.x));
  }
  if (!angles.length) return 0;
  angles.sort((x, y) => x - y);
  return angles[Math.floor(angles.length / 2)];
}

/** How many tasks stand in each row of a page of `tasks` laid out `cols` to a row. */
function rowSizes(tasks: number, cols: number): number[] {
  return Array.from({ length: Math.ceil(tasks / cols) }, (_, r) => Math.min(cols, tasks - r * cols));
}

/**
 * The marks of `tasks` tasks, one or two to a row (row by row, left to right), grouped into each task's corners
 * (top left, top right, bottom left, bottom right) as the page would stand after `turns` quarter turns. The page may
 * be a little tilted; how many tasks share a row is read from the marks: the layout whose rows of marks lie
 * straightest. Which way up the photo was taken is decided by the caller, by which grouping makes the task look like
 * itself.
 */
export function cornersOf(marks: P[], tasks: number, turns: number): P[][] | null {
  if (marks.length !== tasks * 4) return null;
  const turned = marks.map((m) => turn(m, turns));
  const a = -tilt(turned);
  const [c, sn] = [Math.cos(a), Math.sin(a)];
  const upright = turned.map((p, i) => ({ i, p: { x: p.x * c - p.y * sn, y: p.x * sn + p.y * c } }));
  upright.sort((x, y) => x.p.y - y.p.y);

  // Each layout cuts the marks, top to bottom, into rows of marks; the one whose rows are tight and well apart wins.
  let best: { rows: (typeof upright)[]; sizes: number[]; score: number } | null = null;
  for (const cols of tasks > 1 ? [1, 2] : [1]) {
    const sizes = rowSizes(tasks, cols);
    const rows: (typeof upright)[] = [];
    let at = 0;
    for (const n of sizes)
      for (let k = 0; k < 2; k++) {
        rows.push(upright.slice(at, at + 2 * n));
        at += 2 * n;
      }
    const spread = Math.max(...rows.map((r) => r[r.length - 1].p.y - r[0].p.y));
    const gap = Math.min(...rows.slice(1).map((r, k) => r[0].p.y - rows[k][rows[k].length - 1].p.y));
    const score = gap > 0 ? spread / gap : Infinity;
    if (!best || score < best.score) best = { rows, sizes, score };
  }
  if (!best || !Number.isFinite(best.score)) return null;

  const { rows, sizes } = best;
  const out: P[][] = [];
  for (let r = 0; r < sizes.length; r++) {
    const top = [...rows[r * 2]].sort((x, y) => x.p.x - y.p.x);
    const bottom = [...rows[r * 2 + 1]].sort((x, y) => x.p.x - y.p.x);
    for (let j = 0; j < sizes[r]; j++) {
      const [tl, tr, bl, br] = [top[2 * j], top[2 * j + 1], bottom[2 * j], bottom[2 * j + 1]];
      // A task's two marks of a row are side by side, well apart.
      const span = Math.abs(tr.p.x - tl.p.x);
      const rise = Math.abs(tr.p.y - tl.p.y) + Math.abs(br.p.y - bl.p.y);
      if (span === 0 || rise > span * 0.5) return null;
      out.push([tl, tr, bl, br].map((m) => marks[m.i]));
    }
  }
  return out;
}
