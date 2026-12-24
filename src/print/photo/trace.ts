import { STEADY, starsFor } from '../../worlds/studio/games/track';
import { evenLight, gray, type Gray } from './image';
import type { P } from './homography';

// The child's pencil line on a straightened task, scored like the line drawn in the app: the share of the line
// inside the band, and how much of the way it went.

/** A task that can be checked from a photo: its path, the band's half width and the board's size, in board units. */
export interface PhotoTrace {
  pts: P[];
  half: number;
  w: number;
  h: number;
}

/** A bit of the found line, in board units: inside the band or outside it. */
export interface PhotoInk extends P {
  inside: boolean;
}

export interface TraceResult {
  /** The line found, a point every few board units. */
  ink: PhotoInk[];
  /** Share of the line inside the band, 0–1. */
  accuracy: number;
  /** Share of the way the line went along, 0–1. */
  coverage: number;
  stars: 1 | 2 | 3;
  /** Good enough to count the task as done well: the line went most of the way and stayed in the band. */
  right: boolean;
  /** No line found at all: the task was left empty, or the photo too faint. */
  empty: boolean;
}

/** How far a line must go to count as finished. */
export const FINISHED = 0.8;
/** How much darker than the printed sheet a pixel must be to be pencil. */
const DARKER = 0.2;
/** The softest photo (see softness in read.ts), in board units, where a pencil line still comes out about as dark as on the paper. */
const SHARP = 5;

/** The darkest (or with `light`, the lightest) value within `r` pixels of each pixel. */
function widen(g: Gray, r: number, light = false): Gray {
  const { w, h } = g;
  const pick = light ? Math.max : Math.min;
  const start = light ? 0 : 1;
  const rows = gray(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let m = start;
      for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = pick(m, g.data[y * w + k]);
      rows.data[y * w + x] = m;
    }
  }
  const out = gray(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let m = start;
      for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = pick(m, rows.data[k * w + x]);
      out.data[y * w + x] = m;
    }
  }
  return out;
}

/** The path with a point at least every `step` units, so stamping along it leaves no gaps. */
function dense(pts: P[], step: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length; i++) {
    out.push(pts[i]);
    const next = pts[i + 1];
    if (!next) break;
    const n = Math.floor(Math.hypot(next.x - pts[i].x, next.y - pts[i].y) / step);
    for (let k = 1; k < n; k++) out.push({ x: pts[i].x + ((next.x - pts[i].x) * k) / n, y: pts[i].y + ((next.y - pts[i].y) * k) / n });
  }
  return out;
}

/** Marks every pixel within `radius` units of the path. */
function band(pts: P[], radius: number, w: number, h: number, unit: number): Uint8Array {
  const mask = new Uint8Array(w * h);
  const r = radius / unit;
  for (const p of dense(pts, Math.max(1, radius / 3))) {
    const cx = p.x / unit;
    const cy = p.y / unit;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) mask[y * w + x] = 1;
      }
    }
  }
  return mask;
}

/**
 * Pencil on the straightened task: pixels clearly darker than the sheet printed there. `template` is the task as
 * printed, on the same grid. Each printed shade is matched to how it came out in this photo first, so a printer's
 * light grey or a colour printed in grey does not count as pencil. `soft` is how many board units the photo smears an
 * edge over: in a soft or small photo a thin line is blended with the paper beside it, so it is looked for paler, and
 * the print's own blurred edges reach further.
 */
export function findPencil(board: Gray, template: Gray, unit: number, soft = 0): Uint8Array {
  const { w, h } = board;
  const faint = Math.min(1, Math.max(0.35, SHARP / Math.max(1, soft)));
  const even = evenLight(board, Math.max(8, Math.round(48 / unit)));
  const r = Math.max(1, Math.round(Math.min(14, Math.max(5, soft)) / unit));
  const darkest = widen(template, r);
  const lightest = widen(template, r, true);
  // How each printed shade came out in the photo, learnt where the print is even (paper, a filled road), not at the
  // edge of a line, where a slightly imperfect fit mixes paper in.
  const bins = 12;
  const seen: number[][] = Array.from({ length: bins }, () => []);
  for (let i = 0; i < w * h; i++) if (lightest.data[i] - darkest.data[i] < 0.04) seen[Math.min(bins - 1, Math.floor(template.data[i] * bins))].push(even.data[i]);
  const known: { at: number; value: number }[] = [{ at: 0, value: 0 }];
  seen.forEach((vs, b) => {
    if (vs.length < 50) return;
    vs.sort((a, c) => a - c);
    known.push({ at: (b + 0.5) / bins, value: vs[Math.floor(vs.length / 2)] });
  });
  if (known.length === 1) known.push({ at: 1, value: 1 });
  // Shades the sheet has only as thin lines are read between the even ones.
  const expect = (t: number) => {
    let k = 1;
    while (k < known.length - 1 && known[k].at < t) k++;
    const a = known[k - 1];
    const b = known[k];
    if (t >= b.at) return b.value;
    return a.value + ((b.value - a.value) * (t - a.at)) / (b.at - a.at);
  };
  // The board's border, with its frame line and corner marks, never holds the way: it is left out.
  const margin = Math.round(40 / unit);
  const raw = new Uint8Array(w * h);
  for (let y = margin; y < h - margin; y++) {
    for (let x = margin; x < w - margin; x++) {
      const i = y * w + x;
      const shade = expect(darkest.data[i]);
      if (even.data[i] < Math.min(1 - 0.18 * faint, shade - DARKER * faint)) raw[i] = 1;
    }
  }
  // A lone dark pixel is paper grain or a speck of dust, not a line.
  const out = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!raw[i]) continue;
      const n = raw[i - 1] + raw[i + 1] + raw[i - w] + raw[i + w] + raw[i - w - 1] + raw[i - w + 1] + raw[i + w - 1] + raw[i + w + 1];
      if (n >= 2) out[i] = 1;
    }
  }
  return out;
}

/**
 * Scores the pencil found on a task against its band, as the app scores a line drawn on the screen: pencil far from
 * the way (the child's name, a doodle in the corner) is left out, the rest counts inside or outside the band.
 */
export function scoreTrace(pencil: Uint8Array, w: number, h: number, unit: number, trace: PhotoTrace): TraceResult {
  const inside = band(trace.pts, trace.half, w, h, unit);
  const near = band(trace.pts, trace.half + Math.max(trace.half, 60), w, h, unit);
  let total = 0;
  let good = 0;
  for (let i = 0; i < w * h; i++) {
    if (!pencil[i] || !near[i]) continue;
    total++;
    if (inside[i]) good++;
  }

  // How far along: the share of points along the way with pencil in the band beside them.
  const r = trace.half / unit;
  const stops = dense(trace.pts, 8).filter((_, i) => i % 2 === 0);
  let reached = 0;
  for (const p of stops) {
    const cx = p.x / unit;
    const cy = p.y / unit;
    let hit = false;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)) && !hit; y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
        const i = y * w + x;
        if (pencil[i] && inside[i] && (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) {
          hit = true;
          break;
        }
      }
    }
    if (hit) reached++;
  }

  // The line to draw back on screen: a point for each small cell with pencil in it.
  const cell = Math.max(1, Math.round(4 / unit));
  const ink: PhotoInk[] = [];
  for (let cy = 0; cy < h; cy += cell) {
    for (let cx = 0; cx < w; cx += cell) {
      let n = 0;
      let inn = 0;
      for (let y = cy; y < Math.min(h, cy + cell); y++) {
        for (let x = cx; x < Math.min(w, cx + cell); x++) {
          const i = y * w + x;
          if (!pencil[i] || !near[i]) continue;
          n++;
          if (inside[i]) inn++;
        }
      }
      if (n > 0) ink.push({ x: (cx + cell / 2) * unit, y: (cy + cell / 2) * unit, inside: inn * 2 >= n });
    }
  }

  const coverage = stops.length ? reached / stops.length : 0;
  const accuracy = total ? good / total : 0;
  const empty = ink.length < 6;
  const finished = coverage >= FINISHED;
  const stars = empty || !finished ? 1 : starsFor(accuracy);
  return { ink, accuracy, coverage, stars, right: !empty && finished && accuracy >= STEADY, empty };
}
