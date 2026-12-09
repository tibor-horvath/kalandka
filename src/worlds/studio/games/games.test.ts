import { describe, expect, it } from 'vitest';
import { DEFAULT_PROGRESS, type Progress } from '../../../state/progress';
import { FRAME_COST, PICTURES, canCreate, canFrame, colorsOf, easelPicture, frame, framedPictures, paintBalance, paintCost, paintPart, partsPainted, pictureDone } from '../../../state/gallery';
import { MARK_INSET, MARK_SIZE } from '../../../print/photo/markers';
import { BEADS_LEVELS, TRAY, beadStars, buildBeads, onTip, NEEDLE } from './beads';
import { CUT_LEVELS, CUT_SHAPES, PAPER, buildCut, halves } from './cut';
import { DOTS_LEVELS, buildDots, dotsReached } from './dots';
import { LINES_LEVELS, buildLines } from './lines';
import { BOARD_H, BOARD_W, ROAD_LEVELS, buildRoad } from './road';
import { NEAT, STEADY, accuracy, addInk, between, follow, neededHelp, p, resample, starsFor, type Ink, type Pt } from './track';

const ROUNDS = Array.from({ length: 40 }, (_, i) => i);

/** Whole band inside the board, clear of the corner marks the printed sheet carries. */
function staysOnBoard(pts: Pt[], half: number) {
  const corner = MARK_INSET + MARK_SIZE / 2;
  const bad = pts.filter((q) => {
    const off = q.x - half < 0 || q.x + half > BOARD_W || q.y - half < 0 || q.y + half > BOARD_H;
    const inCorner = (q.x < corner + half || q.x > BOARD_W - corner - half) && (q.y < corner + half || q.y > BOARD_H - corner - half);
    return off || inCorner;
  });
  expect(bad, 'points off the board or on a corner mark').toEqual([]);
}

describe('the drawing engine', () => {
  const line = resample([p(100, 200), p(900, 200)]);

  it('moves the progress on along the path, and only while on the band', () => {
    const on = follow(line, 0, p(150, 205), 100, 40);
    expect(on.idx).toBeGreaterThan(0);
    // Beside the road, still within reach: drawn, but the car waits.
    const beside = follow(line, on.idx, p(260, 270), 100, 40);
    expect(beside.strayed).toBe(false);
    expect(beside.idx).toBe(on.idx);
    // Far off: lost.
    expect(follow(line, on.idx, p(260, 400), 100, 40).strayed).toBe(true);
    // Never back.
    expect(follow(line, on.idx, p(100, 200), 100, 40).idx).toBe(on.idx);
  });

  it('cannot jump far ahead in one go', () => {
    expect(follow(line, 0, p(800, 200), 100, 40).idx).toBe(0);
  });

  it('scores the line by its share inside the band', () => {
    let ink: Ink[] = [];
    for (let x = 100; x <= 900; x += 2) ink = addInk(ink, line, p(x, x < 300 ? 260 : 200), 40);
    const acc = accuracy([ink]);
    expect(acc).toBeGreaterThan(0.7);
    expect(acc).toBeLessThan(0.8);
    expect(starsFor(acc)).toBe(2);
    expect(starsFor(NEAT)).toBe(3);
    expect(starsFor(STEADY - 0.01)).toBe(1);
    // A line mostly outside the band needed help: it moves no level up.
    expect(neededHelp(0.6, false)).toBe(true);
    expect(neededHelp(0.95, true)).toBe(true);
    expect(neededHelp(0.95, false)).toBe(false);
  });
});

describe('Kanyargós út', () => {
  it('builds roads that fit on the board, narrower level by level', () => {
    ROAD_LEVELS.forEach((lv, level) => {
      for (const r of ROUNDS) staysOnBoard(buildRoad(level, r).pts, lv.half);
      if (level > 0) expect(lv.half).toBeLessThan(ROAD_LEVELS[level - 1].half);
    });
  });

  it('gives the same road for the same round, and others for others', () => {
    expect(buildRoad(2, 7)).toEqual(buildRoad(2, 7));
    for (let level = 0; level < ROAD_LEVELS.length; level++) {
      const shapes = new Set(ROUNDS.map((r) => JSON.stringify(buildRoad(level, r).pts.slice(0, 40))));
      expect(shapes.size, ROAD_LEVELS[level].name).toBeGreaterThan(5);
    }
  });

  it('starts a leftward road on the right', () => {
    const left = ROUNDS.map((r) => buildRoad(1, r)).find((r) => r.leftward)!;
    expect(left.pts[0].x).toBeGreaterThan(left.pts[left.pts.length - 1].x);
  });
});

describe('Vonalvarázs', () => {
  it('draws every level\'s lines on the board', () => {
    LINES_LEVELS.forEach((lv, level) => {
      for (const r of ROUNDS) staysOnBoard(buildLines(level, r).pts, lv.half);
    });
  });
});

describe('Ollócska', () => {
  it('cuts the sheet edge to edge, or round a shape back to its start, on the paper', () => {
    CUT_LEVELS.forEach((_, level) => {
      for (const r of ROUNDS) {
        const c = buildCut(level, r);
        expect(c.closed).toBe(c.kind in CUT_SHAPES);
        for (const q of c.pts) {
          expect(q.x).toBeGreaterThanOrEqual(PAPER.x - 1);
          expect(q.x).toBeLessThanOrEqual(PAPER.x + PAPER.w + 1);
          expect(q.y).toBeGreaterThan(PAPER.y);
          expect(q.y).toBeLessThan(PAPER.y + PAPER.h);
        }
        const [first, last] = [c.pts[0], c.pts[c.pts.length - 1]];
        if (c.closed) expect(Math.hypot(first.x - last.x, first.y - last.y)).toBeLessThan(12);
        else {
          expect(first.x).toBeCloseTo(PAPER.x, 0);
          expect(last.x).toBeCloseTo(PAPER.x + PAPER.w, 0);
          expect(halves(c.pts)).toHaveLength(2);
        }
      }
    });
  });
});

describe('Pontról pontra', () => {
  it('has more dots level by level, numbered round the picture and back to the first', () => {
    const counts = DOTS_LEVELS.map((_, level) => ROUNDS.map((r) => buildDots(level, r).dots.length));
    counts.forEach((cs, level) => {
      const [lo, hi] = DOTS_LEVELS[level].name.split(' ')[0].split('–').map(Number);
      for (const n of cs) {
        expect(n).toBeGreaterThanOrEqual(lo);
        expect(n).toBeLessThanOrEqual(hi);
      }
    });
    const d = buildDots(0, 3);
    expect(d.marks).toHaveLength(d.dots.length + 1);
    expect(dotsReached(d.marks, d.marks[2])).toBe(3);
    for (const r of ROUNDS) staysOnBoard(buildDots(4, r).pts, DOTS_LEVELS[4].half);
  });
});

describe('Gyöngyfűzés', () => {
  it('puts every pattern bead in the tray, the tray inside its box', () => {
    BEADS_LEVELS.forEach((lv, level) => {
      for (const r of ROUNDS) {
        const b = buildBeads(level, r);
        expect(b.pattern).toHaveLength(lv.count);
        const tray = b.tray.map((t) => t.color);
        for (const c of new Set(b.pattern)) expect(tray.filter((t) => t === c).length).toBeGreaterThanOrEqual(b.pattern.filter((x) => x === c).length);
        for (const t of b.tray) {
          expect(t.home.x - b.bead).toBeGreaterThanOrEqual(TRAY.x);
          expect(t.home.x + b.bead).toBeLessThanOrEqual(TRAY.x + TRAY.w);
          expect(t.home.y - b.bead).toBeGreaterThanOrEqual(TRAY.y);
          expect(t.home.y + b.bead).toBeLessThanOrEqual(TRAY.y + TRAY.h);
        }
      }
    });
  });

  it('takes a bead let go on the needle tip, and gives stars by the beads that rolled back', () => {
    expect(onTip(NEEDLE, 40)).toBe(true);
    expect(onTip({ x: NEEDLE.x + 100, y: NEEDLE.y }, 40)).toBe(false);
    expect(beadStars(0)).toBe(3);
    expect(beadStars(2)).toBe(2);
    expect(beadStars(5)).toBe(1);
  });
});

describe('Képtár', () => {
  const withPaint = (n: number, base: Progress = DEFAULT_PROGRESS): Progress => ({ ...base, worlds: { ...base.worlds, studio: { ...base.worlds.studio, earned: base.worlds.studio.earned + n } } });

  it('paints a part for a drop of paint, and paints over it for free', () => {
    const pic = easelPicture(DEFAULT_PROGRESS)!;
    expect(pic.id).toBe(PICTURES[0].id);
    expect(canCreate(DEFAULT_PROGRESS)).toBe(false);
    let p = withPaint(1);
    expect(canCreate(p)).toBe(true);
    p = paintPart(p, pic.id, 0, '#E5484D');
    expect(paintBalance(p)).toBe(0);
    expect(colorsOf(p, pic.id)[0]).toBe('#E5484D');
    expect(paintCost(p, pic.id, 0)).toBe(0);
    p = paintPart(p, pic.id, 0, '#2E86DE');
    expect(paintBalance(p)).toBe(0);
    expect(partsPainted(p)).toBe(1);
  });

  it('frames a finished picture and puts the next one on the easel', () => {
    const pic = PICTURES[0];
    let p = withPaint(pic.regions.length + FRAME_COST);
    pic.regions.forEach((_, i) => (p = paintPart(p, pic.id, i, '#FFC93C')));
    expect(pictureDone(p, pic.id)).toBe(true);
    expect(canFrame(p, pic.id)).toBe(true);
    p = frame(p, pic.id, 'gold');
    expect(paintBalance(p)).toBe(0);
    expect(framedPictures(p).map((x) => x.id)).toEqual([pic.id]);
    expect(easelPicture(p)!.id).toBe(PICTURES[1].id);
  });
});

describe('a quick hand', () => {
  it('reaches the flag on every road with far-apart pen reports, wobbling inside the road', () => {
    ROAD_LEVELS.forEach((lv, level) => {
      for (const r of [0, 1, 2, 3, 5, 8]) {
        const road = buildRoad(level, r);
        const reach = Math.max(lv.half * 2, lv.half + 46);
        let idx = 0;
        let last: Pt | null = null;
        // A report every 15 samples (60 units), pushed sideways by up to two thirds of the band.
        for (let i = 0; i < road.pts.length && idx < road.pts.length - 1; i += 15) {
          const q = road.pts[i];
          const n = road.pts[Math.min(road.pts.length - 1, i + 1)];
          const len = Math.hypot(n.x - q.x, n.y - q.y) || 1;
          const side = ((i / 15) % 2 ? 1 : -1) * lv.half * 0.66;
          const at = p(q.x - ((n.y - q.y) / len) * side, q.y + ((n.x - q.x) / len) * side);
          for (const s of between(last, at)) idx = follow(road.pts, idx, s, reach, lv.half * 1.15).idx;
          last = at;
        }
        const end = road.pts[road.pts.length - 1];
        for (const s of between(last, end)) idx = follow(road.pts, idx, s, reach, lv.half * 1.15).idx;
        expect(idx, `${lv.name}, round ${r}`).toBe(road.pts.length - 1);
      }
    });
  });
});
