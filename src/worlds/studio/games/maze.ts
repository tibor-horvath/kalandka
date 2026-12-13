import { rng } from '../../../lib/rng';
import { BOARD_H, BOARD_W } from './road';
import { p, resample, type Pt } from './track';
import { type MazeLevel, MAZE_LEVELS } from './levels';

// Útvesztő: draw one line through a maze, from the green start to the paint pot, without crossing a wall. Planning
// comes first, the steady hand second: the line is watched like the road's, along the one way through, so a turn into
// a dead end leaves the way and Pötty calls the line back to where it went wrong. The mazes grow level by level, with
// more turns and narrower corridors. Pure geometry, so it can be tested and shared with the paper sheet.

/** The room the maze takes on the board. */
const MARGIN_X = 70;
const MARGIN_Y = 40;

export interface MazeRound {
  cols: number;
  rows: number;
  /** A cell's side, and the maze's top-left corner on the board. */
  cell: number;
  x0: number;
  y0: number;
  /** The walls, as straight lines on the board (the start's and the end's doorways left open). */
  walls: [Pt, Pt][];
  /** The one way through: from the start cell's middle to the end cell's middle, along the corridors. */
  pts: Pt[];
  half: number;
  /** The start's and the end's cells. */
  start: [number, number];
  end: [number, number];
}

/** Which neighbours each cell is open to: right and down, per cell, row by row. */
interface Passages {
  right: boolean[];
  down: boolean[];
}

/** A maze with exactly one way between any two cells: a random walk that backs up from dead ends. */
function carve(cols: number, rows: number, r: () => number): Passages {
  const right = Array<boolean>(cols * rows).fill(false);
  const down = Array<boolean>(cols * rows).fill(false);
  const seen = Array<boolean>(cols * rows).fill(false);
  const stack = [Math.floor(r() * cols * rows)];
  seen[stack[0]] = true;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const x = c % cols;
    const y = Math.floor(c / cols);
    const next = [
      x > 0 && !seen[c - 1] ? c - 1 : -1,
      x < cols - 1 && !seen[c + 1] ? c + 1 : -1,
      y > 0 && !seen[c - cols] ? c - cols : -1,
      y < rows - 1 && !seen[c + cols] ? c + cols : -1
    ].filter((n) => n >= 0);
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(r() * next.length)];
    if (n === c + 1) right[c] = true;
    else if (n === c - 1) right[n] = true;
    else if (n === c + cols) down[c] = true;
    else down[n] = true;
    seen[n] = true;
    stack.push(n);
  }
  return { right, down };
}

/** The cells on the way from one cell to another (there is only one). */
function solve(cols: number, rows: number, { right, down }: Passages, from: number, to: number): number[] {
  const prev = Array<number>(cols * rows).fill(-2);
  prev[from] = -1;
  const queue = [from];
  while (queue.length) {
    const c = queue.shift()!;
    if (c === to) break;
    const x = c % cols;
    const open = [x < cols - 1 && right[c] ? c + 1 : -1, x > 0 && right[c - 1] ? c - 1 : -1, down[c] ? c + cols : -1, c >= cols && down[c - cols] ? c - cols : -1];
    for (const n of open) {
      if (n < 0 || n >= cols * rows || prev[n] !== -2) continue;
      prev[n] = c;
      queue.push(n);
    }
  }
  const way: number[] = [];
  for (let c = to; c !== -1; c = prev[c]) way.unshift(c);
  return way;
}

export function buildMaze(level: number, round: number): MazeRound {
  const { cols, rows } = MAZE_LEVELS[level];
  const r = rng(round * 151 + level * 19 + 7);
  const cell = Math.floor(Math.min((BOARD_W - 2 * MARGIN_X) / cols, (BOARD_H - 2 * MARGIN_Y) / rows));
  const x0 = Math.round((BOARD_W - cols * cell) / 2);
  const y0 = Math.round((BOARD_H - rows * cell) / 2);
  const passages = carve(cols, rows, r);
  // In on the left, out on the right, each at a row of its own choosing; mirrored half the time.
  const flip = r() < 0.5;
  const sy = Math.floor(r() * rows);
  const ey = Math.floor(r() * rows);
  const [sx, ex] = flip ? [cols - 1, 0] : [0, cols - 1];
  const way = solve(cols, rows, passages, sy * cols + sx, ey * cols + ex);
  const mid = (c: number) => p(x0 + ((c % cols) + 0.5) * cell, y0 + (Math.floor(c / cols) + 0.5) * cell);
  const pts = resample(way.map(mid));
  const at = (x: number, y: number) => p(x0 + x * cell, y0 + y * cell);
  const walls: [Pt, Pt][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = y * cols + x;
      if (x < cols - 1 && !passages.right[c]) walls.push([at(x + 1, y), at(x + 1, y + 1)]);
      if (y < rows - 1 && !passages.down[c]) walls.push([at(x, y + 1), at(x + 1, y + 1)]);
    }
  }
  // The outer walls, the doorways at the start and the end left open.
  walls.push([at(0, 0), at(cols, 0)], [at(0, rows), at(cols, rows)]);
  for (let y = 0; y < rows; y++) {
    if (!(sx === 0 && sy === y) && !(ex === 0 && ey === y)) walls.push([at(0, y), at(0, y + 1)]);
    if (!(sx === cols - 1 && sy === y) && !(ex === cols - 1 && ey === y)) walls.push([at(cols, y), at(cols, y + 1)]);
  }
  return { cols, rows, cell, x0, y0, walls, pts, half: Math.round(cell * 0.3), start: [sx, sy], end: [ex, ey] };
}

// ---------- judging the child's line ----------

/** Whether two segments touch or cross (end points included). */
function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const side = (p1: Pt, p2: Pt, q: Pt) => Math.sign((p2.x - p1.x) * (q.y - p1.y) - (p2.y - p1.y) * (q.x - p1.x));
  const d1 = side(c, d, a);
  const d2 = side(c, d, b);
  const d3 = side(a, b, c);
  const d4 = side(a, b, d);
  if (d1 * d2 > 0 || d3 * d4 > 0) return false;
  if (d1 === 0 && d2 === 0) {
    // On one line: they touch only if their boxes overlap.
    return Math.max(a.x, b.x) >= Math.min(c.x, d.x) && Math.max(c.x, d.x) >= Math.min(a.x, b.x) && Math.max(a.y, b.y) >= Math.min(c.y, d.y) && Math.max(c.y, d.y) >= Math.min(a.y, b.y);
  }
  return true;
}

/** Whether a step of the line from `a` to `b` goes through a wall. */
export function throughWall(maze: Pick<MazeRound, 'walls'>, a: Pt, b: Pt): boolean {
  return maze.walls.some(([c, d]) => crosses(a, b, c, d));
}

/** Whether a point is on the maze's floor, inside its outer walls. */
export function onFloor(maze: Pick<MazeRound, 'cols' | 'rows' | 'cell' | 'x0' | 'y0'>, q: Pt): boolean {
  return q.x >= maze.x0 && q.x <= maze.x0 + maze.cols * maze.cell && q.y >= maze.y0 && q.y <= maze.y0 + maze.rows * maze.cell;
}

/**
 * How the maze judges the child's line: a turn into a dead end is a try, the way a five-year-old plans, so it counts as
 * inside; only a line through a wall or off the maze counts as outside, and it stays outside until it is back on the way.
 * One judge per task: it remembers whether the line is through a wall.
 */
export function mazeJudge(maze: MazeRound): (q: Pt, prev: Pt | null, onBand: boolean) => boolean {
  let through = false;
  return (q, prev, onBand) => {
    // Through a wall, or off the maze (the doorways' stretch of the way excepted): outside until back on the way.
    if ((prev && throughWall(maze, prev, q)) || (!onBand && !onFloor(maze, q))) {
      through = true;
      return false;
    }
    if (onBand) through = false;
    return !through;
  };
}

export { type MazeLevel, MAZE_LEVELS };
