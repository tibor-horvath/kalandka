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
    // A mark some 7 to 16 pixels wide may lose its corners altogether, so there a round one is kept too: how the marks stand
    // (see findTasks) tells them from anything else, and the sheets' own dots are far smaller than a mark.
    const solid = area / Math.max(1, far + 0.5);
    if (solid < 1.55 || solid > (area > 40 && area < 260 ? 3.4 : 2.85)) continue;
    out.push({ x: cx, y: cy, area });
  }
  return out;
}

/** A task's four marks in a photo: top left, top right, bottom left, bottom right. */
type Quad = [Blob, Blob, Blob, Blob];

/** Four squares standing as a task's marks do: the way across and down it, its middle, and how far it is from a printed board seen straight on (0 is just like it). */
interface Found {
  quad: Quad;
  mid: P;
  across: P;
  down: P;
  off: number;
}

const size = (p: P) => Math.hypot(p.x, p.y);

/** Every four squares that stand as the marks of a `w`×`h` board do, as big as the marks would be on it, whichever way it is turned. */
function findQuads(blobs: Blob[], w: number, h: number): Found[] {
  const out: Found[] = [];
  const [bw, bh] = [w - 2 * MARK_INSET, h - 2 * MARK_INSET];
  const alike = (a: Blob, b: Blob) => a.area < b.area * 2 && b.area < a.area * 2;
  // How many times too long or too short: a board taken at an angle is squeezed one way, so never exactly none.
  const stretch = (got: number, want: number) => Math.abs(Math.log(got / want));
  for (const tl of blobs) {
    const unit = Math.sqrt(tl.area) / MARK_SIZE;
    for (const tr of blobs) {
      if (tr === tl || !alike(tl, tr)) continue;
      const top = { x: tr.x - tl.x, y: tr.y - tl.y };
      const wide = size(top);
      const long = stretch(wide, bw * unit);
      if (long > 0.45) continue;
      for (const bl of blobs) {
        if (bl === tl || bl === tr || !alike(tl, bl)) continue;
        const left = { x: bl.x - tl.x, y: bl.y - tl.y };
        const tall = size(left);
        const shape = stretch(tall / wide, bh / bw);
        if (shape > 0.4) continue;
        // Down is a quarter turn clockwise from across, give or take the angle of the camera.
        const square = (top.x * left.y - top.y * left.x) / (wide * tall);
        if (square < 0.88) continue;
        for (const br of blobs) {
          if (br === tl || br === tr || br === bl || !alike(tl, br)) continue;
          const open = Math.hypot(tr.x + left.x - br.x, tr.y + left.y - br.y) / tall;
          if (open > 0.18) continue;
          out.push({
            quad: [tl, tr, bl, br],
            mid: { x: (tl.x + tr.x + bl.x + br.x) / 4, y: (tl.y + tr.y + bl.y + br.y) / 4 },
            across: { x: (tr.x - tl.x + br.x - bl.x) / 2, y: (tr.y - tl.y + br.y - bl.y) / 2 },
            down: { x: (bl.x - tl.x + br.x - tr.x) / 2, y: (bl.y - tl.y + br.y - tr.y) / 2 },
            off: open + shape + long / 2 + (1 - square)
          });
        }
      }
    }
  }
  return out;
}

/** The task next to `from` on the page, `right` of it or below it (or, with `back`, left of it or above it). */
function nextTo(from: Found, all: Found[], used: Set<Blob>, right: boolean, back: boolean): Found | null {
  const { across: u, down: v } = from;
  const det = u.x * v.y - u.y * v.x;
  let best: Found | null = null;
  let bestCost = Infinity;
  for (const f of all) {
    if (f.quad.some((m) => used.has(m))) continue;
    const d = { x: f.mid.x - from.mid.x, y: f.mid.y - from.mid.y };
    // How many tasks across and down from `from` it stands. Two boards never overlap, so it is over one.
    const a = (d.x * v.y - d.y * v.x) / det;
    const b = (u.x * d.y - u.y * d.x) / det;
    const along = (right ? a : b) * (back ? -1 : 1);
    if (along < 1.04 || along > 2.2 || Math.abs(right ? b : a) > 0.2) continue;
    // Neighbours are of about one size and stand the same way.
    if (Math.hypot(f.across.x - u.x, f.across.y - u.y) > size(u) * 0.25 || Math.hypot(f.down.x - v.x, f.down.y - v.y) > size(v) * 0.25) continue;
    const cost = along + 4 * f.off;
    if (cost < bestCost) [best, bestCost] = [f, cost];
  }
  return best;
}

/** How many tasks stand in each row of a page of `tasks` laid out `cols` to a row. */
function rowSizes(tasks: number, cols: number): number[] {
  return Array.from({ length: Math.ceil(tasks / cols) }, (_, r) => Math.min(cols, tasks - r * cols));
}

/**
 * The ways the squares in a photo can be the marks of a page of `tasks` boards of `w`×`h`, one or two to a row: each
 * task's corners (top left, top right, bottom left, bottom right), row by row. A photo has other dark squares too (the
 * QR codes' corners, the weave of a placemat), some as big as a mark, so the marks are known by how they stand: four
 * to a board, and the boards beside and below each other. Each board is found from its neighbour, so a page taken at
 * an angle or not lying flat is followed too. Which way up the photo was taken is decided by the caller, by which one
 * makes the tasks look like themselves.
 */
export function findTasks(blobs: Blob[], tasks: number, w: number, h: number): P[][][] {
  // From the likeliest board on, so a page is grown from a true one before a chance one.
  const quads = findQuads(blobs, w, h).sort((a, b) => a.off - b.off);
  const seen = new Set<Found>();
  const pages: { quads: P[][]; off: number }[] = [];
  for (const seed of quads) {
    if (seen.has(seed)) continue;
    const cells = new Map<string, { f: Found; c: number; r: number }>([['0,0', { f: seed, c: 0, r: 0 }]]);
    const queue = [...cells.values()];
    const used = new Set<Blob>(seed.quad);
    seen.add(seed);
    while (queue.length && cells.size <= tasks) {
      const { f, c, r } = queue.shift()!;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${c + dc},${r + dr}`;
        if (cells.has(key)) continue;
        const next = nextTo(f, quads, used, dc !== 0, dc + dr < 0);
        if (!next) continue;
        const cell = { f: next, c: c + dc, r: r + dr };
        cells.set(key, cell);
        queue.push(cell);
        seen.add(next);
        next.quad.forEach((m) => used.add(m));
      }
    }
    if (cells.size !== tasks) continue;
    const list = [...cells.values()].sort((a, b) => a.r - b.r || a.c - b.c);
    const c0 = Math.min(...list.map((q) => q.c));
    const cols = Math.max(...list.map((q) => q.c)) - c0 + 1;
    if (cols > 2) continue;
    const want = rowSizes(tasks, cols).flatMap((n, r) => Array.from({ length: n }, (_, c) => ({ r, c })));
    if (!list.every((q, i) => q.r - list[0].r === want[i].r && q.c - c0 === want[i].c)) continue;
    pages.push({ quads: list.map((q) => q.f.quad.map(({ x, y }) => ({ x, y }))), off: list.reduce((sum, q) => sum + q.f.off, 0) });
  }
  return pages.sort((a, b) => a.off - b.off).map((q) => q.quads);
}
