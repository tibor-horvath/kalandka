import { homography, mapPoint, type Homography, type P } from './homography';
import { double, evenLight, halve, sample, warp, type Gray } from './image';
import { MARK_SIZE, findSquares, findTasks, markCenters } from './markers';
import { findPencil, scoreTrace, type PhotoTrace, type TraceResult } from './trace';

// Reading a photo of a finished page: find each task's corner marks, straighten the task, find the pencil on it and
// score it. Plain arrays in and out, so it is tested without a camera (see read.test.ts).

/** Board units per pixel of a straightened task. */
export const UNIT = 2;
/**
 * The photo is searched for marks at up to this size. Not less: on a page of two tasks to a row a mark is only some
 * 3 mm wide, and at half this size it is a blob of about 10 pixels whose corners the blur rounds off, so it no longer
 * reads as a square (see findSquares) and the page cannot be read.
 */
const FIND_SIDE = 2400;
/**
 * A photo smaller than this (one sent on in a chat app comes shrunk) is enlarged for the search: a mark of 5 or 6
 * pixels is too coarse to tell from a dot, blended to twice the size it is a square again.
 */
const SMALL_SIDE = 1200;
/** How alike the straightened photo and the printed task must be to trust the fit. */
const MIN_LIKENESS = 0.2;
/** How many ways of finding the page in the photo are compared with the print. */
const MAX_TRIES = 8;

export interface ReadTask {
  result: TraceResult;
  /** The task straightened out of the photo, for the grown-up to compare. */
  board: Gray;
}

export type ReadPage = { ok: true; tasks: ReadTask[] } | { ok: false; reason: 'marks' | 'fit' };

/** How alike two pictures of the same size are, from -1 to 1 (Pearson's correlation). */
export function likeness(a: Gray, b: Gray): number {
  const n = a.data.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a.data[i];
    mb += b.data[i];
  }
  ma /= n;
  mb /= n;
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < n; i++) {
    const da = a.data[i] - ma;
    const db = b.data[i] - mb;
    ab += da * db;
    aa += da * da;
    bb += db * db;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/** Where the page's tasks may stand in the photo: each task's four marks, in photo pixels (see findTasks). */
function pagesIn(photo: Gray, { w, h }: PhotoTrace, tasks: number): P[][][] {
  let small = photo;
  let scale = 1;
  while (Math.max(small.w, small.h) > FIND_SIDE) {
    small = halve(small);
    scale *= 2;
  }
  while (Math.max(small.w, small.h) < SMALL_SIDE) {
    small = double(small);
    scale /= 2;
  }
  // A pixel of the searched picture covers `scale` of the photo's: its middle is half such a pixel in.
  const inPhoto = (m: P) => ({ x: (m.x + 0.5) * scale - 0.5, y: (m.y + 0.5) * scale - 0.5 });
  return findTasks(findSquares(small), tasks, w, h)
    .slice(0, MAX_TRIES)
    .map((quads) => quads.map((q) => q.map(inPhoto)));
}

/** Maps a task's board onto its four marks in the photo. */
function fit(trace: PhotoTrace, corners: P[]): Homography | null {
  return homography(markCenters(trace.w, trace.h), corners);
}

/**
 * How soft the photo is on a task, in board units: how wide a band the sharp printed edge of a corner mark is smeared
 * over, by a small photo's pixels or a lens out of focus alike. The middle one of the marks' inner edges.
 */
export function softness(photo: Gray, h: Homography, { w, h: tall }: PhotoTrace): number {
  const widths: number[] = [];
  const step = 0.5;
  for (const m of markCenters(w, tall)) {
    const [ix, iy] = [m.x < w / 2 ? 1 : -1, m.y < tall / 2 ? 1 : -1];
    for (const [dx, dy] of [[ix, 0], [0, iy]]) {
      // From the mark's middle out onto the paper beside it.
      const line: number[] = [];
      for (let d = 0; d <= MARK_SIZE * 1.3; d += step) {
        const p = mapPoint(h, { x: m.x + dx * d, y: m.y + dy * d });
        line.push(sample(photo, p.x, p.y));
      }
      const dark = Math.min(...line);
      const range = Math.max(...line) - dark;
      const from = line.findIndex((v) => v > dark + range * 0.25);
      const to = line.findIndex((v) => v > dark + range * 0.75);
      widths.push((to - from) * step * 2);
    }
  }
  widths.sort((a, b) => a - b);
  return widths[Math.floor(widths.length / 2)];
}

/**
 * Reads a photo of a page of tasks, one or two to a row. `templates[i]` is task i as printed, straightened
 * the same way (UNIT board units a pixel), and `traces[i]` its path. The page may be photographed any way up.
 */
export function readPage(photo: Gray, templates: Gray[], traces: PhotoTrace[]): ReadPage {
  const pages = pagesIn(photo, traces[0], traces.length);
  if (!pages.length) return { ok: false, reason: 'marks' };

  // Which way up: the one whose tasks, straightened, look most like the printed ones.
  let best: { quads: P[][]; score: number } | null = null;
  for (const quads of pages) {
    let score = 0;
    for (let i = 0; i < traces.length; i++) {
      const h = fit(traces[i], quads[i]);
      if (h) score += likeness(evenLight(warp(photo, h, traces[i].w, traces[i].h, UNIT), 24), templates[i]) / traces.length;
    }
    if (!best || score > best.score) best = { quads, score };
  }
  if (!best || best.score < MIN_LIKENESS) return { ok: false, reason: 'fit' };

  const tasks: ReadTask[] = [];
  for (let i = 0; i < traces.length; i++) {
    const h = fit(traces[i], best.quads[i]);
    if (!h) return { ok: false, reason: 'fit' };
    const board = warp(photo, h, traces[i].w, traces[i].h, UNIT);
    const pencil = findPencil(board, templates[i], UNIT, softness(photo, h, traces[i]));
    tasks.push({ result: scoreTrace(pencil, board.w, board.h, UNIT, traces[i]), board });
  }
  return { ok: true, tasks };
}
