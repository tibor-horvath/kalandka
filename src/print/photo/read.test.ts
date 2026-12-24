import { describe, expect, it } from 'vitest';
import { homography, mapPoint, type P } from './homography';
import { gray, halve, type Gray } from './image';
import { MARK_SIZE, findSquares, findTasks, markCenters } from './markers';
import { UNIT, likeness, readPage } from './read';
import { findPencil, scoreTrace, type PhotoTrace } from './trace';

const W = 1000;
const H = 560;

/** A wavy path across the board, like a Kanyargós út road. */
const PATH: P[] = Array.from({ length: 201 }, (_, i) => ({ x: 120 + i * 3.8, y: 280 + 110 * Math.sin(i / 20) }));
const TRACE: PhotoTrace = { pts: PATH, half: 40, w: W, h: H };

/** Paints a disc of `value` into a picture. */
function disc(g: Gray, cx: number, cy: number, r: number, value: number) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (x >= 0 && y >= 0 && x < g.w && y < g.h && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) g.data[y * g.w + x] = value;
}

function line(g: Gray, pts: P[], r: number, value: number, scale = 1, shift = 0) {
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < 6; k++) {
      const x = pts[i].x + ((pts[i + 1].x - pts[i].x) * k) / 6;
      const y = pts[i].y + ((pts[i + 1].y - pts[i].y) * k) / 6 + shift;
      disc(g, x * scale, y * scale, r, value);
    }
}

/** The printed task on a board grid: grey road edges, corner marks, a white board. */
function template(unit: number): Gray {
  const g = gray(W / unit, H / unit);
  const edge = PATH.map((p) => ({ x: p.x, y: p.y - 40 }));
  const edge2 = PATH.map((p) => ({ x: p.x, y: p.y + 40 }));
  line(g, edge, 3 / unit, 0.62, 1 / unit);
  line(g, edge2, 3 / unit, 0.62, 1 / unit);
  for (const c of markCenters(W, H)) for (let y = -MARK_SIZE / 2; y < MARK_SIZE / 2; y++) for (let x = -MARK_SIZE / 2; x < MARK_SIZE / 2; x++) g.data[Math.floor((c.y + y) / unit) * g.w + Math.floor((c.x + x) / unit)] = 0.05;
  return g;
}

/** A photo of one task: the board drawn through a mapping onto a bigger picture, pencil included, a little shadow. */
function photo(pencil: P[] | null, map: (p: P) => P, size: [number, number]): Gray {
  const board = template(1);
  if (pencil) line(board, pencil, 2.5, 0.35);
  const inv = homography(
    markCenters(W, H).map(map),
    markCenters(W, H)
  )!;
  const g = gray(size[0], size[1], 0.92);
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const b = mapPoint(inv, { x, y });
      const shade = 0.92 - (0.25 * x) / g.w;
      if (b.x >= 0 && b.y >= 0 && b.x < W && b.y < H) g.data[y * g.w + x] = board.data[Math.floor(b.y) * W + Math.floor(b.x)] * shade;
      else g.data[y * g.w + x] = 0.55;
    }
  return g;
}

describe('photo check', () => {
  it('maps four points onto four others', () => {
    const from = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }];
    const to = [{ x: 5, y: 7 }, { x: 30, y: 5 }, { x: 3, y: 40 }, { x: 33, y: 44 }];
    const h = homography(from, to)!;
    from.forEach((p, i) => {
      const q = mapPoint(h, p);
      expect(q.x).toBeCloseTo(to[i].x, 6);
      expect(q.y).toBeCloseTo(to[i].y, 6);
    });
  });

  it('finds solid squares, and not dots, rings or lines', () => {
    const g = gray(400, 300);
    for (let y = 40; y < 70; y++) for (let x = 40; x < 70; x++) g.data[y * 400 + x] = 0.1; // a square
    disc(g, 200, 60, 16, 0.1); // a dot
    for (let y = 150; y < 190; y++) for (let x = 40; x < 80; x++) if (x < 47 || x > 72 || y < 157 || y > 182) g.data[y * 400 + x] = 0.1; // a ring
    line(g, [{ x: 150, y: 200 }, { x: 350, y: 260 }], 2, 0.1); // a line
    const found = findSquares(g);
    expect(found).toHaveLength(1);
    expect(found[0].x).toBeCloseTo(54.5, 0);
  });

  /** Marks as findSquares gives them, all of a board's own size. */
  const blobs = (ps: P[]) => ps.map((p) => ({ ...p, area: MARK_SIZE ** 2 }));
  const only = (ps: P[]) => ps.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }));

  it('groups the marks of tasks one under the other, whichever way up', () => {
    const marks = [...markCenters(W, H), ...markCenters(W, H).map((p) => ({ x: p.x, y: p.y + 700 }))];
    // The marks alone fit the right way up and upside down; the tasks' pictures tell which.
    const ways = findTasks(blobs(marks), 2, W, H);
    expect(ways).toHaveLength(2);
    expect(ways).toContainEqual([marks.slice(0, 4), marks.slice(4, 8)]);
    expect(ways).toContainEqual([marks.slice(4, 8).reverse(), marks.slice(0, 4).reverse()]);
    const turned = marks.map((p) => ({ x: -p.y, y: p.x }));
    expect(findTasks(blobs(turned), 2, W, H)).toContainEqual([turned.slice(0, 4), turned.slice(4, 8)]);
    expect(findTasks(blobs(marks.slice(1)), 2, W, H)).toEqual([]);
  });

  it('groups two tasks to a row, row by row, on a tilted page, among other dark squares', () => {
    // Eight boards two to a row, as on a Sok, kisebb sheet: rows only a little apart.
    const at = (t: number) => ({ x: (t % 2) * 1300, y: Math.floor(t / 2) * 660 });
    const marks = Array.from({ length: 8 }, (_, t) => markCenters(W, H).map((p) => ({ x: p.x + at(t).x, y: p.y + at(t).y }))).flat();
    const a = 0.07;
    const tilted = marks.map((p) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }));
    // A QR code's three corners above and below the tasks, as big as marks and bigger, and gaps in a placemat's weave.
    const others = [
      ...[[-150, -700], [100, -700], [-150, -450], [2300, 2750], [2550, 2750], [2300, 3000]].map(([x, y]) => ({ x, y, area: 2200 })),
      ...Array.from({ length: 24 }, (_, i) => ({ x: -420 - ((i * 37) % 90), y: -600 + i * 151, area: 700 + ((i * 7919) % 2900) }))
    ];
    const shuffled = [...blobs(tilted), ...others].map((p, i) => ({ p, k: (i * 7919) % 62 })).sort((x, y) => x.k - y.k).map((x) => x.p);
    const ways = findTasks(shuffled, 8, W, H).map((quads) => quads.map(only));
    expect(ways).toContainEqual(Array.from({ length: 8 }, (_, t) => only(tilted.slice(t * 4, t * 4 + 4))));
    // Three tasks one under the other stay one to a row.
    const column = Array.from({ length: 3 }, (_, t) => markCenters(W, H).map((p) => ({ x: p.x, y: p.y + t * 640 }))).flat();
    expect(findTasks(blobs(column), 3, W, H)).toContainEqual([column.slice(0, 4), column.slice(4, 8), column.slice(8, 12)]);
  });

  it('scores pencil inside the band as neat, and outside as not', () => {
    const t = template(UNIT);
    const neat = photo(PATH, (p) => p, [W, H]);
    const board = { w: t.w, h: t.h, data: new Float32Array(t.w * t.h) };
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) board.data[y * t.w + x] = neat.data[(y * UNIT + 1) * W + x * UNIT + 1];
    const good = scoreTrace(findPencil(board, t, UNIT), t.w, t.h, UNIT, TRACE);
    expect(good.coverage).toBeGreaterThan(0.9);
    expect(good.accuracy).toBeGreaterThan(0.9);
    expect(good.stars).toBe(3);
    expect(good.right).toBe(true);

    const off = photo(PATH.map((p) => ({ x: p.x, y: p.y + 70 })), (p) => p, [W, H]);
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) board.data[y * t.w + x] = off.data[(y * UNIT + 1) * W + x * UNIT + 1];
    const bad = scoreTrace(findPencil(board, t, UNIT), t.w, t.h, UNIT, TRACE);
    expect(bad.accuracy).toBeLessThan(0.3);
    expect(bad.right).toBe(false);
  });

  it('says a task left empty is empty', () => {
    const t = template(UNIT);
    const r = scoreTrace(findPencil(t, t, UNIT), t.w, t.h, UNIT, TRACE);
    expect(r.empty).toBe(true);
    expect(r.right).toBe(false);
  });

  it('reads a page photographed at an angle, and upside down', () => {
    const t = template(UNIT);
    // Tilted and squeezed, as from a phone held over the table.
    const tilt = (p: P) => ({ x: 90 + p.x * 1.1 + p.y * 0.08, y: 70 + p.y * 1.05 - p.x * 0.05 + p.x * p.y * 0.00002 });
    const page = readPage(photo(PATH, tilt, [1300, 800]), [t], [TRACE]);
    expect(page.ok).toBe(true);
    if (page.ok) {
      expect(page.tasks[0].result.right).toBe(true);
      expect(page.tasks[0].result.coverage).toBeGreaterThan(0.85);
    }
    const flip = (p: P) => ({ x: 1150 - p.x, y: 700 - p.y });
    const upside = readPage(photo(PATH, flip, [1300, 800]), [t], [TRACE]);
    expect(upside.ok).toBe(true);
    if (upside.ok) expect(upside.tasks[0].result.right).toBe(true);
  });

  // Drawing and blurring a photo of 4.3 million pixels takes seconds on a busy machine, so it gets more than the default 5.
  it('reads a page of eight tasks two to a row, photographed whole and a little turned', { timeout: 30_000 }, () => {
    // A Sok, kisebb sheet as a phone sees it: the page fills a 1800×2400 photo, so a task's corner mark is only some
    // 20 pixels wide, its corners softened by the lens; the page is turned a little on the table.
    const board = template(1);
    const pencil = PATH.map((p) => ({ x: p.x, y: p.y + 6 }));
    line(board, pencil, 2.5, 0.35);
    const [k, a, ox, oy] = [0.55, 0.02, 300, 260];
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let g = gray(1800, 2400, 0.5);
    for (let y = 0; y < g.h; y++)
      for (let x = 0; x < g.w; x++) {
        // Photo pixel back to page units: undo the shift, the turn and the scale.
        const [dx, dy] = [x - ox, y - oy];
        const u = (dx * c + dy * s) / k;
        const v = (-dx * s + dy * c) / k;
        if (u < -60 || v < -60 || u > 2160 || v > 2560) continue;
        let value = 0.95;
        const col = Math.floor(u / 1100);
        const row = Math.floor(v / 640);
        const [bx, by] = [Math.floor(u - col * 1100), Math.floor(v - row * 640)];
        if (col >= 0 && col < 2 && row >= 0 && row < 4 && bx < W && by < H) value = board.data[by * W + bx] * 0.95;
        g.data[y * g.w + x] = value * (1 - (0.2 * x) / g.w);
      }
    // A slightly soft lens: three passes of a 3×3 blur.
    for (let pass = 0; pass < 3; pass++) {
      const soft = gray(g.w, g.h, 0.5);
      for (let y = 1; y < g.h - 1; y++)
        for (let x = 1; x < g.w - 1; x++) {
          let sum = 0;
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) sum += g.data[(y + j) * g.w + x + i];
          soft.data[y * g.w + x] = sum / 9;
        }
      g = soft;
    }

    const t = template(UNIT);
    const page = readPage(g, Array(8).fill(t), Array(8).fill(TRACE));
    expect(page.ok).toBe(true);
    if (page.ok) {
      expect(page.tasks).toHaveLength(8);
      page.tasks.forEach((task) => expect(task.result.right).toBe(true));
    }
  });

  it('reads a small photo with QR codes and a woven mat in it, and leaves the empty tasks empty', () => {
    // As sent on in a chat app: 540×760, a mark not 6 pixels wide and a pencil line thinner than one.
    const empty = template(1);
    const drawn = template(1);
    line(drawn, PATH, 3, 0.35);
    const [k, a, ox, oy] = [0.32, 0.03, 200, 260];
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const big = gray(1080, 1520, 0.55);
    const block = (x0: number, y0: number, side: number) => {
      for (let y = y0; y < y0 + side; y++) for (let x = x0; x < x0 + side; x++) big.data[y * big.w + x] = 0.08;
    };
    for (let y = 0; y < big.h; y++)
      for (let x = 0; x < big.w; x++) {
        const u = ((x - ox) * c + (y - oy) * s) / k;
        const v = (-(x - ox) * s + (y - oy) * c) / k;
        if (u < -200 || v < -600 || u > 2400 || v > 3100) continue;
        const [col, row] = [Math.floor(u / 1300), Math.floor(v / 660)];
        const [bx, by] = [Math.floor(u - col * 1300), Math.floor(v - row * 660)];
        const on = col >= 0 && col < 2 && row >= 0 && row < 4 && bx < W && by < H;
        // Every other task is drawn, the rest left empty; the paper has a little grain.
        const board = (row * 2 + col) % 2 ? empty : drawn;
        big.data[y * big.w + x] = (on ? board.data[by * W + bx] : 0.95) * (0.97 + 0.03 * Math.sin(x * 12.9898 + y * 78.233));
      }
    for (const [x, y] of [[190, 110], [250, 110], [190, 170], [860, 1170], [920, 1170], [860, 1230]]) block(x, y, 15);
    for (let i = 0; i < 24; i++) block(8 + ((i * 37) % 70), 20 + i * 61, 10 + ((i * 7) % 9));

    const t = template(UNIT);
    const page = readPage(halve(big), Array(8).fill(t), Array(8).fill(TRACE));
    expect(page.ok).toBe(true);
    if (page.ok) {
      expect(page.tasks.map((task) => task.result.right)).toEqual([true, false, true, false, true, false, true, false]);
      expect(page.tasks[1].result.coverage).toBeLessThan(0.2);
    }
  });

  it('says so when the marks are not in the photo', () => {
    expect(readPage(gray(600, 400), [template(UNIT)], [TRACE])).toEqual({ ok: false, reason: 'marks' });
  });

  it('measures how alike two pictures are', () => {
    const a = template(UNIT);
    expect(likeness(a, a)).toBeCloseTo(1, 5);
  });
});
