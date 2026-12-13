import { homography, type Homography, type P } from './homography';
import { evenLight, halve, warp, type Gray } from './image';
import { cornersOf, findSquares, markCenters, pickMarks } from './markers';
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
/** How alike the straightened photo and the printed task must be to trust the fit. */
const MIN_LIKENESS = 0.2;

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

/** The marks in the photo, in photo pixels. */
function marksIn(photo: Gray, count: number): P[] | null {
  let small = photo;
  let scale = 1;
  while (Math.max(small.w, small.h) > FIND_SIDE) {
    small = halve(small);
    scale *= 2;
  }
  const marks = pickMarks(findSquares(small), count);
  // A pixel of the small picture covers `scale` of the photo's: its middle is half a small pixel in.
  return marks ? marks.map((m) => ({ x: (m.x + 0.5) * scale - 0.5, y: (m.y + 0.5) * scale - 0.5 })) : null;
}

/** Maps a task's board onto its four marks in the photo. */
function fit(trace: PhotoTrace, corners: P[]): Homography | null {
  return homography(markCenters(trace.w, trace.h), corners);
}

/**
 * Reads a photo of a page of tasks, one or two to a row. `templates[i]` is task i as printed, straightened
 * the same way (UNIT board units a pixel), and `traces[i]` its path. The page may be photographed any way up.
 */
export function readPage(photo: Gray, templates: Gray[], traces: PhotoTrace[]): ReadPage {
  const marks = marksIn(photo, traces.length * 4);
  if (!marks) return { ok: false, reason: 'marks' };

  // Which way up: the grouping whose first task, straightened, looks most like the printed one.
  let best: { quads: P[][]; score: number } | null = null;
  for (let turns = 0; turns < 4; turns++) {
    const quads = cornersOf(marks, traces.length, turns);
    if (!quads) continue;
    const h = fit(traces[0], quads[0]);
    if (!h) continue;
    const score = likeness(evenLight(warp(photo, h, traces[0].w, traces[0].h, UNIT), 24), templates[0]);
    if (!best || score > best.score) best = { quads, score };
  }
  if (!best || best.score < MIN_LIKENESS) return { ok: false, reason: 'fit' };

  const tasks: ReadTask[] = [];
  for (let i = 0; i < traces.length; i++) {
    const h = fit(traces[i], best.quads[i]);
    if (!h) return { ok: false, reason: 'fit' };
    const board = warp(photo, h, traces[i].w, traces[i].h, UNIT);
    const pencil = findPencil(board, templates[i], UNIT);
    tasks.push({ result: scoreTrace(pencil, board.w, board.h, UNIT, traces[i]), board });
  }
  return { ok: true, tasks };
}
