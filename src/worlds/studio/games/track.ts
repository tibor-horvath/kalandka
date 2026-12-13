// The Festőműhely's drawing games share one way of watching a finger: a guide path (a road, a dashed line, a cut
// line, the dots' lines) with a band around it, and the child's own line. Unlike Mézút, the line drawn is the
// finger's own, wobbles and all: how much of it stayed inside the band is the task's measure. Progress along the
// path only ever moves forward and waits while the finger is far off, so a slip never undoes what was drawn.
// Pure geometry, so it can be tested and shared with the photo check of paper sheets.

export interface Pt {
  x: number;
  y: number;
}

/** Distance between samples on a guide path, and between kept points of the child's line. */
export const STEP = 4;

/** How far ahead of the progress point the finger may pull it on: keeps a loop or a corner from being skipped. */
const LOOKAHEAD = 100;
/** Behind the progress point still counts as near the path. */
const LOOKBACK = 36;
/** This close to the end, the path is finished. */
const END_SNAP = 14;

// ---------- building paths ----------

export const p = (x: number, y: number): Pt => ({ x, y });

export function resample(pts: Pt[], step = STEP): Pt[] {
  if (pts.length < 2) return pts.slice();
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    let d = step - carry;
    while (d <= len) {
      const t = d / len;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      d += step;
    }
    carry = len - (d - step);
  }
  const last = pts[pts.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > 0.5) out.push(last);
  return out;
}

/** A smooth curve through every point (Catmull–Rom), `n` pieces per span. */
export function smooth(points: Pt[], n = 16): Pt[] {
  if (points.length < 3) return points.slice();
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
      });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** An elliptical arc from angle a0 to a1 in degrees (0 = right, 90 = down, as on screen). */
export function arc(c: Pt, rx: number, ry: number, a0: number, a1: number, n = 48): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return { x: c.x + rx * Math.cos(a), y: c.y + ry * Math.sin(a) };
  });
}

/** Joins pieces end to start, dropping each repeated joint. */
export function join(...pieces: Pt[][]): Pt[] {
  return pieces.flatMap((piece, i) => (i === 0 ? piece : piece.slice(1)));
}

export function length(pts: Pt[]): number {
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return n;
}

/** SVG path data for a list of points. */
export function pathData(pts: Pt[]): string {
  return pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('');
}

/** Direction of travel at a sample, in degrees (0 = right, 90 = down). */
export function heading(pts: Pt[], idx: number): number {
  const a = pts[Math.max(0, Math.min(idx, pts.length - 2))];
  const b = pts[Math.min(pts.length - 1, Math.max(idx, 0) + 3)];
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

// ---------- distance to a path ----------

function segDistance(q: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / len2));
  return Math.hypot(q.x - (a.x + t * dx), q.y - (a.y + t * dy));
}

/** The shortest distance from a point to a path (its segments, not just its samples). */
export function distanceTo(pts: Pt[], q: Pt, from = 0, to = pts.length - 1): number {
  if (pts.length === 1) return Math.hypot(q.x - pts[0].x, q.y - pts[0].y);
  let best = Infinity;
  for (let i = Math.max(1, from + 1); i <= Math.min(to, pts.length - 1); i++) best = Math.min(best, segDistance(q, pts[i - 1], pts[i]));
  return best;
}

// ---------- following the finger ----------

export interface Follow {
  /** How far along the path the drawing has come (sample index). */
  idx: number;
  /** The finger is too far from the path: progress waits for it to come back. */
  strayed: boolean;
  /** The finger is off the band: its line is drawn, but the progress waits until it is back on. */
  off: boolean;
  done: boolean;
}

/**
 * Moves the progress point forward to the path sample nearest the finger, looking only a short way ahead. Within
 * `reach` the finger still counts as with the line (its ink is drawn, as out of the band), but the progress only
 * moves while the finger is on the band itself, within `onBand` of the path: a line drawn beside the road or across
 * its bends does not reach the flag, the car waits until it is back on the road. Never moves backwards.
 */
export function follow(pts: Pt[], idx: number, finger: Pt, reach: number, onBand = reach): Follow {
  const last = pts.length - 1;
  const ahead = Math.min(last, idx + Math.round(LOOKAHEAD / STEP));
  const behind = Math.max(0, idx - Math.round(LOOKBACK / STEP));
  let best = idx;
  let bestD = Infinity;
  let nearestD = Infinity;
  for (let i = behind; i <= ahead; i++) {
    const d = Math.hypot(pts[i].x - finger.x, pts[i].y - finger.y);
    nearestD = Math.min(nearestD, d);
    if (i >= idx && d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const strayed = nearestD > reach;
  let next = !strayed && bestD <= Math.min(reach, onBand) ? Math.max(idx, best) : idx;
  if (last - next <= Math.round(END_SNAP / STEP)) next = last;
  return { idx: next, strayed, off: strayed || nearestD > onBand, done: next === last };
}

/** How far beyond the progress point a line back on the band may pull it on, when it followed the way there. */
const CATCH_UP = 420;
/** The share of the path between the progress point and the line's place that the line must have followed. */
const FOLLOWED = 0.6;

/**
 * A line that left the band once and carried on along the path (beside it, then back on it) catches the progress up:
 * where the finger is on the band further along, within CATCH_UP, and the child's line passed near most of the path
 * on the way there, the progress jumps to it. A line cutting across a loop or a spiral's turn missed the stretch it
 * skipped, so it never catches up there. The end itself catches a line within `near`, not only on the band, and from
 * any way back: a line that followed the whole way beside the path and stops just beside the end has finished (the
 * car drives on off the road; that stretch counts as outside). Gives the new progress point, or null.
 */
export function catchUp(pts: Pt[], idx: number, finger: Pt, onBand: number, ink: Pt[], near: number): number | null {
  const from = idx + Math.round(LOOKAHEAD / STEP);
  const to = Math.min(pts.length - 1, idx + Math.round(CATCH_UP / STEP));
  let best = -1;
  let bestD = Infinity;
  const end = pts.length - 1;
  for (let i = from; i <= to; i++) {
    const d = Math.hypot(pts[i].x - finger.x, pts[i].y - finger.y);
    if (d <= (i === end ? Math.max(onBand, near) : onBand) && d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best < 0 && end > idx && Math.hypot(pts[end].x - finger.x, pts[end].y - finger.y) <= Math.max(onBand, near)) best = end;
  if (best < 0) return null;
  let followed = 0;
  let checked = 0;
  for (let i = idx; i <= best; i += 2) {
    checked++;
    if (ink.some((q) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y) <= near)) followed++;
  }
  if (followed < FOLLOWED * checked) return null;
  return last(pts, best);
}

/** The progress point, snapped to the end when it is that close. */
function last(pts: Pt[], i: number): number {
  return pts.length - 1 - i <= Math.round(END_SNAP / STEP) ? pts.length - 1 : i;
}

/**
 * After a catch-up, the line's points that were judged against the stretch where the progress waited are judged again
 * against the stretch it caught up over (`from` … `to`, sample indexes): a point on the band there is inside after all.
 */
export function rejudge(line: Ink[], pts: Pt[], from: number, to: number, half: number): Ink[] {
  const a = Math.max(0, from - Math.round(LOOKBACK / STEP));
  const b = Math.min(pts.length - 1, to + Math.round(LOOKBACK / STEP));
  return line.map((q) => (q.inside || distanceTo(pts, q, a, b) > half ? q : { ...q, inside: true }));
}

/**
 * The points a moving pen passed between two reports, at most `gap` apart, ending at `to`. A quick hand or a
 * skipped frame moves the pen further between two reports than the progress may jump: stepped through, the
 * progress keeps up with every stretch the pen drew.
 */
export function between(from: Pt | null, to: Pt, gap = 12): Pt[] {
  if (!from) return [to];
  const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / gap));
  return Array.from({ length: n }, (_, i) => p(from.x + ((to.x - from.x) * (i + 1)) / n, from.y + ((to.y - from.y) * (i + 1)) / n));
}

/** A touch may (re)start drawing anywhere near the progress point or a little ahead of it. */
export function canGrab(pts: Pt[], idx: number, finger: Pt, reach: number): boolean {
  const ahead = Math.min(pts.length - 1, idx + Math.round(LOOKAHEAD / STEP));
  for (let i = Math.max(0, idx - Math.round(LOOKBACK / STEP)); i <= ahead; i++) {
    if (Math.hypot(pts[i].x - finger.x, pts[i].y - finger.y) <= reach) return true;
  }
  return false;
}

// ---------- the child's line ----------

/** One kept point of the child's line, and whether it was inside the band. */
export interface Ink extends Pt {
  inside: boolean;
}

/**
 * Decides whether a point of the line counts as inside, where the band alone is not the measure (the maze: a turn into
 * a dead end is a try, not a slip). Gets the point, the line's point before it (null at a stroke's start) and whether
 * the point is on the band.
 */
export type InkJudge = (q: Pt, prev: Pt | null, onBand: boolean) => boolean;

/**
 * Adds the finger's new position to the line: a point every STEP of movement, so a slow hand and a quick one
 * count the same, each marked inside or outside the band (`half` either side of the path), or as `judge` says.
 * `near` limits the check to the stretch of path around the progress point, so a line crossing another part of
 * the path (a loop, a spiral) is not counted as on it.
 */
export function addInk(line: Ink[], pts: Pt[], at: Pt, half: number, near?: { idx: number }, judge?: InkJudge): Ink[] {
  const prev = line.at(-1);
  const from = near ? Math.max(0, near.idx - Math.round((LOOKAHEAD * 1.5) / STEP)) : 0;
  const to = near ? Math.min(pts.length - 1, near.idx + Math.round((LOOKAHEAD * 1.5) / STEP)) : pts.length - 1;
  const mark = (q: Pt, before: Pt | null): Ink => {
    const onBand = distanceTo(pts, q, from, to) <= half;
    return { x: q.x, y: q.y, inside: judge ? judge(q, before, onBand) : onBand };
  };
  if (!prev) return [mark(at, null)];
  const d = Math.hypot(at.x - prev.x, at.y - prev.y);
  if (d < STEP) return line;
  // A quick flick leaves gaps between events: fill them so every stretch of the line is counted.
  const n = Math.floor(d / STEP);
  const added: Ink[] = [];
  let before: Pt = prev;
  for (let k = 1; k <= n; k++) {
    const q = { x: prev.x + ((at.x - prev.x) * k) / n, y: prev.y + ((at.y - prev.y) * k) / n };
    added.push(mark(q, before));
    before = q;
  }
  return [...line, ...added];
}

/** The share of the child's line inside the band, 0 … 1; an empty line counts as all inside. */
export function accuracy(lines: Ink[][]): number {
  const all = lines.flat();
  if (all.length === 0) return 1;
  return all.filter((q) => q.inside).length / all.length;
}

/** The pieces of a line that stay inside or outside the band, for drawing it in two colours. */
export function runs(line: Ink[]): { inside: boolean; pts: Pt[] }[] {
  const out: { inside: boolean; pts: Pt[] }[] = [];
  for (const q of line) {
    const cur = out.at(-1);
    if (cur && cur.inside === q.inside) cur.pts.push(q);
    else out.push({ inside: q.inside, pts: cur ? [cur.pts.at(-1)!, q] : [q] });
  }
  return out;
}

// ---------- the measure of a task ----------

/** A line this much inside the band is a task done without help, and the second star. */
export const STEADY = 0.7;
/** The third star: a line almost wholly inside. */
export const NEAT = 0.9;

/** Stars for a finished line: three for a neat one, two for a steady one, one for finishing. */
export function starsFor(acc: number): 1 | 2 | 3 {
  return acc >= NEAT ? 3 : acc >= STEADY ? 2 : 1;
}

/** A drawing task needed help when the child asked to be shown, or when much of the line went outside. */
export function neededHelp(acc: number, asked: boolean): boolean {
  return asked || acc < STEADY;
}
