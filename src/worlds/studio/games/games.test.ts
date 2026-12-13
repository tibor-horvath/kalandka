import { describe, expect, it } from 'vitest';
import { DEFAULT_PROGRESS, type Progress } from '../../../state/progress';
import {
  FRAME_COST,
  OWN_COLOURS_MAX,
  PICTURES,
  THEMES,
  VISIT_PICTURES as GALLERY_VISIT,
  canCreate,
  canFrame,
  colorsOf,
  easelPicture,
  fillsOf,
  frame,
  framedPictures,
  keepOwnColour,
  mixColours,
  paintMix,
  paintBalance,
  paintCost,
  paintPart,
  partsPainted,
  pictureById,
  pictureDone,
  putOnEasel,
  shadeOf,
  subjectsIn,
  todaysSubjects,
  unpaintPart,
  versionsOf
} from '../../../state/gallery';
import { SUBJECTS } from '../../../state/galleryPictures';
import { MARK_INSET, MARK_SIZE } from '../../../print/photo/markers';
import { COPY_LEVELS, COPY_NEAT, COPY_SHAPES, COPY_STEADY, PAD, VISIT_SHAPES, buildCopy, visitShapes, copyHelped, copyReady, copyStars, scoreCopy } from './copy';
import { CUT_LEVELS, CUT_SHAPES, PAPER, buildCut, halves } from './cut';
import { DOTS_LEVELS, DOT_PICTURES, LETTERS, VISIT_PICTURES, buildDots, dotLabel, dotsReached, guessChoices, pictureParts, visitPictures } from './dots';
import { LINES_LEVELS, buildLines, linePath } from './lines';
import { BOARD_H, BOARD_W, ROAD_LEVELS, buildRoad } from './road';
import { MAZE_LEVELS, buildMaze, mazeJudge, throughWall } from './maze';
import { CELL, COLOUR_LEVELS, COLOUR_PICTURES, CRAYONS_X, PIC_X, PIC_Y, buildColour, colourAt, coverageGrid, inside, partAt, partDone } from './colour';
import { NEAT, STEADY, accuracy, addInk, between, catchUp, follow, neededHelp, p, resample, starsFor, type Ink, type Pt } from './track';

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
  it('lets a car that left the road catch up further along, but not jump a hairpin', () => {
    // A winding road: the line went beside it (half the road's width again off) and is back on it further along.
    const road = buildRoad(3, 2);
    const near = road.half + 24;
    const beside = road.pts.slice(40, 110).map((q) => p(q.x, q.y + road.half + 12));
    expect(catchUp(road.pts, 40, road.pts[110], road.half, beside, near)).toBe(110);
    // The serpentine: straight down from the first row to the second, skipping the turn, does not catch up.
    const serp = buildRoad(4, 0);
    const turnStart = serp.pts.findIndex((q, i) => i > 0 && Math.abs(q.y - serp.pts[0].y) > 20);
    const below = serp.pts.findIndex((q, i) => i > turnStart && Math.abs(q.y - serp.pts[0].y) > 150);
    const down = resample([serp.pts[turnStart - 30], p(serp.pts[turnStart - 30].x, serp.pts[below].y)], 4);
    const landing = serp.pts.reduce((best, q, i) => (i > turnStart && Math.hypot(q.x - down.at(-1)!.x, q.y - down.at(-1)!.y) < Math.hypot(serp.pts[best].x - down.at(-1)!.x, serp.pts[best].y - down.at(-1)!.y) ? i : best), turnStart);
    // From far back too: the whole way beside the road, to just beside the flag.
    const along = road.pts.slice(40).map((q) => p(q.x, q.y + road.half + 12));
    expect(catchUp(road.pts, 40, along.at(-1)!, road.half, along, near)).toBe(road.pts.length - 1);
    // But not a finger that jumped to the flag without following the way.
    expect(catchUp(road.pts, 40, road.pts.at(-1)!, road.half, road.pts.slice(0, 40), near)).toBeNull();
    // A line that followed the road beside it and stops just beside the flag has finished.
    const end = road.pts.length - 1;
    const tail = road.pts.slice(end - 60).map((q) => p(q.x, q.y + road.half + 12));
    expect(catchUp(road.pts, end - 60, tail.at(-1)!, road.half, tail, near)).toBe(end);
    expect(catchUp(serp.pts, turnStart - 30, serp.pts[landing], serp.half, [...serp.pts.slice(0, turnStart - 30), ...down], serp.half + 24)).toBeNull();
  });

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

  it('catches the progress up when a line that drifted off carries on along the wall, but not across a loop', () => {
    const castle = linePath('castle');
    const half = 28;
    // Stuck at sample 60; the line went on beside the wall (20 off) and is back on the band at sample 120.
    const beside = castle.slice(60, 120).map((q) => p(q.x + 20, q.y));
    expect(catchUp(castle, 60, castle[120], half, beside, half + 24)).toBe(120);
    // No line along the way: no catch-up.
    expect(catchUp(castle, 60, castle[120], half, [], half + 24)).toBeNull();
    // Loops: a finger jumping to the next loop without going round this one does not catch up.
    const loops = linePath('loops');
    expect(catchUp(loops, 40, loops[110], half, [loops[40], loops[110]], half + 24)).toBeNull();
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
  it('rings the next dot at once on the first two levels, and only after a pause from the third', () => {
    DOTS_LEVELS.forEach((lv, level) => expect(lv.ringAfter > 0, lv.name).toBe(level >= 2));
  });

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
    DOTS_LEVELS.forEach((lv, level) => {
      for (const r of ROUNDS) staysOnBoard(buildDots(level, r).pts, lv.half);
    });
  });

  it('knows every picture its levels name, and keeps each dot clear of the others', () => {
    const crowded: string[] = [];
    DOTS_LEVELS.forEach((lv) => {
      for (const id of lv.pictures) {
        const pic = DOT_PICTURES[id];
        expect(pic, id).toBeDefined();
        const all = pictureParts(pic).flat();
        for (let i = 0; i < all.length; i++)
          for (let j = i + 1; j < all.length; j++) {
            const gap = Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y);
            if (gap < lv.dot * 2 + 6) crowded.push(`${lv.name}: ${id} ${i + 1}–${j + 1} (${Math.round(gap)} < ${lv.dot * 2 + 6})`);
          }
      }
    });
    expect(crowded).toEqual([]);
  });

  it('has a wide pool per level, but a visit draws only a few, the same all day', () => {
    DOTS_LEVELS.forEach((lv, level) => {
      expect(lv.pictures.length, lv.name).toBeGreaterThanOrEqual(5);
      const today = visitPictures(level, '2026-12-13');
      expect(today).toHaveLength(Math.min(VISIT_PICTURES, lv.pictures.length));
      expect(new Set(ROUNDS.map((r) => buildDots(level, r, '2026-12-13').picture.id))).toEqual(new Set(today));
    });
    expect(visitPictures(0)).toEqual(DOTS_LEVELS[0].pictures);
  });

  it('counts in twos, goes by letters, and breaks two-part pictures where the pen lifts', () => {
    const twos = DOTS_LEVELS.findIndex((l) => l.labels === 'twos');
    const letters = DOTS_LEVELS.findIndex((l) => l.labels === 'letters');
    expect(dotLabel('twos', 0)).toBe('2');
    expect(dotLabel('twos', 14)).toBe('30');
    expect(dotLabel('letters', 2)).toBe('C');
    for (const r of ROUNDS) expect(buildDots(letters, r).dots.length).toBeLessThanOrEqual(LETTERS.length);
    expect(buildDots(twos, 0).labels).toBe('twos');
    const two = DOTS_LEVELS.findIndex((l) => l.name.includes('két részben'));
    for (const r of ROUNDS) {
      const d = buildDots(two, r);
      expect(d.parts).toHaveLength(2);
      expect(d.breaks).toHaveLength(1);
      expect(d.marks).toHaveLength(d.dots.length + 2);
      // The part ends back at its first dot; the next sample is the second part's first dot.
      expect(d.pts[d.breaks[0]]).toEqual(d.dots[0]);
      expect(d.pts[d.breaks[0] + 1]).toEqual(d.dots[d.parts[0]]);
      expect(d.order[d.parts[0] + 1]).toBe(d.parts[0]);
    }
  });

  it('shows the whole way on the first two levels only, and asks for a guess from the second', () => {
    DOTS_LEVELS.forEach((_, level) => {
      const d = buildDots(level, 0);
      expect(d.lane).toBe(level < 2 ? 'all' : 'next');
      expect(d.guess).toBe(level > 0);
    });
    for (const pic of Object.values(DOT_PICTURES)) {
      const c = guessChoices(pic, 3);
      expect(c).toHaveLength(3);
      expect(c.filter((q) => q.id === pic.id)).toHaveLength(1);
      expect(new Set(c.map((q) => q.id)).size).toBe(3);
    }
  });
});

describe('Formamásoló', () => {
  /**
   * A shape's strokes drawn on the sheet: moved to `at`, `size` across, swaying slowly up to `wobble` the way an
   * unsteady hand drifts, with a little jitter on top, as a finger reports it.
   */
  const drawn = (id: string, size = 300, wobble = 0, at = { x: PAD.x + 100, y: PAD.y + 100 }) => {
    let seed = 7;
    const jitter = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return (seed / 233280 - 0.5) * Math.min(4, wobble);
    };
    return COPY_SHAPES[id].strokes.map((st) =>
      resample(st.map((q) => p(at.x + (q.x * size) / 100, at.y + (q.y * size) / 100)), 4).map((q, i) =>
        p(q.x + wobble * Math.sin(i / 9) + jitter(), q.y + wobble * Math.cos(i / 13) + jitter())
      )
    );
  };

  it('has every level\'s shapes, and gives each in turn', () => {
    COPY_LEVELS.forEach((lv, level) => {
      for (const id of lv.shapes) expect(COPY_SHAPES[id], id).toBeDefined();
      const seen = new Set(lv.shapes.map((_, r) => buildCopy(level, r).shape.id));
      expect(seen.size).toBe(lv.shapes.length);
      if (level > 0) expect(lv.tol).toBeLessThanOrEqual(COPY_LEVELS[level - 1].tol);
    });
  });

  it('practises a few of the level\'s shapes in one visit, and others on other days', () => {
    COPY_LEVELS.forEach((lv, level) => {
      const days = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
      const seenAcross = new Set<string>();
      for (const day of days) {
        const today = new Set(ROUNDS.map((r) => buildCopy(level, r, day).shape.id));
        expect(today.size).toBe(Math.min(VISIT_SHAPES, lv.shapes.length));
        expect([...today].sort()).toEqual([...visitShapes(level, day)].sort());
        today.forEach((id) => seenAcross.add(id));
      }
      // Over a month every shape of the level comes up.
      expect(seenAcross.size, lv.name).toBe(lv.shapes.length);
    });
  });

  it('takes a faithful copy, at any size and place, as a near match', () => {
    for (const lv of COPY_LEVELS) {
      for (const id of lv.shapes) {
        for (const size of [160, 300, 460]) {
          const sc = scoreCopy(COPY_SHAPES[id], drawn(id, size, 3, { x: PAD.x + 20, y: PAD.y + 20 }), lv.tol);
          expect(sc.match, `${id} at ${size}`).toBeGreaterThanOrEqual(COPY_NEAT);
          expect(copyStars(sc.match)).toBe(3);
        }
      }
    }
  });

  it('keeps a wobbly hand\'s copy a done one, without help on the first level', () => {
    const sc = scoreCopy(COPY_SHAPES.circle, drawn('circle', 300, 14), COPY_LEVELS[0].tol);
    expect(sc.match).toBeGreaterThanOrEqual(COPY_STEADY);
    expect(copyHelped(sc.match, false)).toBe(false);
    expect(copyHelped(sc.match, true)).toBe(true);
  });

  it('tells a different shape from the model', () => {
    const tol = COPY_LEVELS[1].tol;
    // A circle for a square, a lying line for a standing one, a triangle for a diamond.
    expect(scoreCopy(COPY_SHAPES.square, drawn('circle'), tol).match).toBeLessThan(COPY_NEAT);
    expect(scoreCopy(COPY_SHAPES.stand, drawn('lie'), tol).match).toBeLessThan(COPY_STEADY);
    expect(scoreCopy(COPY_SHAPES.diamond, drawn('triangle'), tol).match).toBeLessThan(COPY_STEADY);
  });

  it('waits for a missing part or a tiny drawing before judging, and does not count it', () => {
    const tol = COPY_LEVELS[1].tol;
    const half = drawn('cross').slice(0, 1);
    expect(copyReady(half, scoreCopy(COPY_SHAPES.cross, half, tol))).toBe('missing');
    const tiny = drawn('cross', 40);
    expect(copyReady(tiny, scoreCopy(COPY_SHAPES.cross, tiny, tol))).toBe('small');
    const whole = drawn('cross');
    expect(copyReady(whole, scoreCopy(COPY_SHAPES.cross, whole, tol))).toBe('ok');
    expect(copyReady([], scoreCopy(COPY_SHAPES.cross, [], tol))).toBe('missing');
  });

  it('does not take a scribble over a dense shape, or a copy with extra lines, as a near match', () => {
    const tol = COPY_LEVELS[6].tol;
    // The star gone over again, and a long line down its middle.
    const busy = [...drawn('star'), ...drawn('star', 300, 6), resample([p(PAD.x + 260, PAD.y + 100), p(PAD.x + 262, PAD.y + 400)], 4)];
    expect(copyStars(scoreCopy(COPY_SHAPES.star, busy, tol).match)).toBeLessThan(3);
    // Straight lines crossing the star every which way.
    const crossing = [0, 30, 60, 90, 120, 150].map((deg) => {
      const a = (deg * Math.PI) / 180;
      const c = p(PAD.x + 250, PAD.y + 262);
      return resample([p(c.x - 150 * Math.cos(a), c.y - 150 * Math.sin(a)), p(c.x + 150 * Math.cos(a), c.y + 150 * Math.sin(a))], 4);
    });
    expect(scoreCopy(COPY_SHAPES.star, crossing, tol).match).toBeLessThan(COPY_STEADY);
  });

  it('takes a slanted line drawn a little steeper as a slanted line, below a near match', () => {
    // The model's slant is about 51°; this one about 36°, the way the right way round.
    const line = [resample([p(PAD.x + 60, PAD.y + 420), p(PAD.x + 460, PAD.y + 120)], 4)];
    const sc = scoreCopy(COPY_SHAPES.slash, line, COPY_LEVELS[2].tol);
    expect(copyStars(sc.match)).toBe(2);
    // Tilted the other way round, it is the other slant: no match.
    const other = [resample([p(PAD.x + 60, PAD.y + 120), p(PAD.x + 460, PAD.y + 420)], 4)];
    expect(scoreCopy(COPY_SHAPES.slash, other, COPY_LEVELS[2].tol).match).toBeLessThan(COPY_STEADY);
  });

  it('takes an envelope drawn a little flatter as a near match, untilted', () => {
    const flat = COPY_SHAPES.envelope.strokes.map((st) => resample(st.map((q) => p(PAD.x + 40 + q.x * 4.7, PAD.y + 60 + q.y * 3.4)), 4));
    const sc = scoreCopy(COPY_SHAPES.envelope, flat, COPY_LEVELS[4].tol);
    expect(sc.turn).toBe(0);
    expect(copyStars(sc.match)).toBe(3);
    // A square drawn twice as wide as tall is not a square.
    const wide = COPY_SHAPES.square.strokes.map((st) => resample(st.map((q) => p(PAD.x + 20 + q.x * 5, PAD.y + 100 + q.y * 2.5)), 4));
    expect(copyStars(scoreCopy(COPY_SHAPES.square, wide, COPY_LEVELS[1].tol).match)).toBeLessThan(3);
  });

  it('marks stray lines beside the shape down', () => {
    const tol = COPY_LEVELS[1].tol;
    const clean = scoreCopy(COPY_SHAPES.cross, drawn('cross'), tol);
    const scribble = [...drawn('cross'), resample([p(PAD.x + 30, PAD.y + 30), p(PAD.x + 130, PAD.y + 60), p(PAD.x + 40, PAD.y + 120)], 6)];
    const messy = scoreCopy(COPY_SHAPES.cross, scribble, tol);
    expect(messy.onModel).toBeLessThan(clean.onModel);
  });
});

describe('Képtár', () => {
  const withPaint = (n: number, base: Progress = DEFAULT_PROGRESS): Progress => ({ ...base, worlds: { ...base.worlds, studio: { ...base.worlds.studio, earned: base.worlds.studio.earned + n } } });

  it('has six themes of six pictures, each with an easy and a harder version on top of it', () => {
    expect(THEMES).toHaveLength(6);
    for (const t of THEMES) expect(subjectsIn(t.id)).toHaveLength(6);
    expect(new Set(SUBJECTS.map((s) => s.id)).size).toBe(SUBJECTS.length);
    for (const s of SUBJECTS) {
      const [few, many] = versionsOf(s.id);
      expect(few.regions.length, s.id).toBeGreaterThanOrEqual(4);
      expect(few.regions.length, s.id).toBeLessThanOrEqual(8);
      expect(many.regions.length, s.id).toBeGreaterThan(few.regions.length + 3);
      expect(many.regions.slice(0, few.regions.length)).toEqual(few.regions);
      for (const r of many.regions) {
        expect(r.name, s.id).toMatch(/^(a|az) /);
        expect(r.d, `${s.id}: ${r.name}`).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it('keeps the first eight pictures under their old ids, so saved colours carry over', () => {
    for (const id of ['boat', 'house', 'flower', 'fish', 'balloon', 'butterfly', 'mushroom', 'rocket']) expect(pictureById(id)?.level, id).toBe('few');
    expect(pictureById('boat')!.regions).toHaveLength(6);
  });

  it('starts with an empty easel, and an older save keeps painting the picture it began', () => {
    expect(easelPicture(DEFAULT_PROGRESS)).toBeNull();
    const old = { ...withPaint(1), gallery: { house: ['#E5484D', null, null, null, null, null, null] } };
    expect(easelPicture(old)!.id).toBe('house');
    expect(easelPicture(putOnEasel(old, 'owl+'))!.id).toBe('owl+');
  });

  it('paints a part for a drop of paint, paints over it for free, and undoes the first paint with the drop back', () => {
    expect(canCreate(DEFAULT_PROGRESS)).toBe(false);
    let p = putOnEasel(withPaint(1), 'cat');
    expect(canCreate(p)).toBe(true);
    p = paintPart(p, 'cat', 0, '#E5484D');
    expect(paintBalance(p)).toBe(0);
    expect(paintCost(p, 'cat', 0)).toBe(0);
    p = paintPart(p, 'cat', 0, '#2E86DE:stars');
    expect(paintBalance(p)).toBe(0);
    expect(fillsOf(p, 'cat')[0]).toEqual({ color: '#2E86DE', pattern: 'stars' });
    expect(partsPainted(p)).toBe(1);
    p = unpaintPart(p, 'cat', 0);
    expect(colorsOf(p, 'cat')[0]).toBeNull();
    expect(paintBalance(p)).toBe(1);
  });

  it('frames a finished picture in its room; the easel is empty for the next, and the subject leaves the picker', () => {
    const pic = pictureById('crab+')!;
    let p = putOnEasel(withPaint(pic.regions.length + FRAME_COST), pic.id);
    pic.regions.forEach((_, i) => (p = paintPart(p, pic.id, i, '#FFC93C')));
    expect(pictureDone(p, pic.id)).toBe(true);
    expect(canFrame(p, pic.id)).toBe(true);
    p = frame(p, pic.id, 'rainbow');
    expect(paintBalance(p)).toBe(0);
    expect(framedPictures(p).map((x) => x.id)).toEqual([pic.id]);
    expect(easelPicture(p)).toBeNull();
    expect(canFrame(p, 'crab')).toBe(false);
    for (const day of ['2026-12-13', '2026-12-14', '2026-12-15']) expect(todaysSubjects(p, 'sea', day).map((s) => s.id)).not.toContain('crab');
  });

  it('offers a few pictures a day per theme, and always the ones begun', () => {
    const days = ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16'];
    for (const t of THEMES) {
      const picks = days.map((d) => todaysSubjects(DEFAULT_PROGRESS, t.id, d).map((s) => s.id));
      for (const list of picks) expect(list).toHaveLength(GALLERY_VISIT);
      expect(new Set(picks.flat()).size, t.id).toBeGreaterThan(GALLERY_VISIT);
    }
    const begun = { ...DEFAULT_PROGRESS, gallery: { 'whale+': ['#2E86DE'] } };
    for (const d of days) expect(todaysSubjects(begun, 'sea', d)[0].id).toBe('whale');
  });

  it('mixes colours, shades them, and keeps a few of the child\'s own', () => {
    expect(mixColours('#FFFF00', '#0000FF')).toBe('#808080');
    const green = paintMix('#FFC93C', '#2E86DE');
    expect(parseInt(green.slice(3, 5), 16)).toBeGreaterThan(Math.max(parseInt(green.slice(1, 3), 16), parseInt(green.slice(5, 7), 16)));
    expect(shadeOf('#2E86DE', 'base')).toBe('#2E86DE');
    expect(shadeOf('#000000', 'light')).toBe('#808080');
    let p = DEFAULT_PROGRESS;
    for (let i = 0; i < OWN_COLOURS_MAX + 2; i++) p = keepOwnColour(p, `#00000${i}`);
    p = keepOwnColour(p, '#000003');
    expect(p.galleryColours).toHaveLength(OWN_COLOURS_MAX);
    expect(p.galleryColours[0]).toBe('#000003');
  });

  it('has more than the old eight pictures to hang', () => {
    expect(PICTURES.length).toBe(SUBJECTS.length * 2);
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

describe('Útvesztő', () => {
  it('builds mazes on the board, one way through from door to door, bigger level by level', () => {
    MAZE_LEVELS.forEach((lv, level) => {
      for (const r of ROUNDS) {
        const m = buildMaze(level, r);
        staysOnBoard(m.pts, m.half);
        expect(m.cols * m.cell).toBeLessThanOrEqual(BOARD_W);
        expect(m.rows * m.cell).toBeLessThanOrEqual(BOARD_H);
        // The way starts in the start's cell and ends in the end's, on opposite sides.
        const cellOf = (q: Pt) => [Math.floor((q.x - m.x0) / m.cell), Math.floor((q.y - m.y0) / m.cell)];
        expect(cellOf(m.pts[0])).toEqual(m.start);
        expect(cellOf(m.pts[m.pts.length - 1])).toEqual(m.end);
        expect(Math.abs(m.start[0] - m.end[0])).toBe(m.cols - 1);
        // The way never crosses a wall: no wall stands between two cells the way steps through.
        const cross = (o: Pt, q: Pt, t: Pt) => (q.x - o.x) * (t.y - o.y) - (q.y - o.y) * (t.x - o.x);
        let through = 0;
        for (let i = 1; i < m.pts.length; i++) {
          const [a, b] = [m.pts[i - 1], m.pts[i]];
          for (const [c, d] of m.walls) if (cross(c, d, a) * cross(c, d, b) < 0 && cross(a, b, c) * cross(a, b, d) < 0) through++;
        }
        expect(through, `level ${level}, round ${r}: the way goes through a wall`).toBe(0);
      }
      if (level > 0) {
        expect(lv.cols * lv.rows).toBeGreaterThan(MAZE_LEVELS[level - 1].cols * MAZE_LEVELS[level - 1].rows);
        expect(buildMaze(level, 0).half).toBeLessThan(buildMaze(level - 1, 0).half);
      }
    });
  }, 30_000);

  it('counts a try down a dead end as inside, and a line through a wall as outside until it is back on the way', () => {
    const m = buildMaze(2, 3);
    const judge = mazeJudge(m);
    // A step along the way, inside the floor.
    expect(judge(m.pts[10], m.pts[9], true)).toBe(true);
    // A step off the band into a corridor (no wall between): a try, inside.
    const cellMid = (x: number, y: number) => p(m.x0 + (x + 0.5) * m.cell, m.y0 + (y + 0.5) * m.cell);
    const wall = m.walls.find(([a, b]) => a.x === b.x && a.x > m.x0 && a.x < m.x0 + m.cols * m.cell)!;
    const mid = p(wall[0].x, (wall[0].y + wall[1].y) / 2);
    const left = p(mid.x - m.cell * 0.3, mid.y);
    const right = p(mid.x + m.cell * 0.3, mid.y);
    expect(throughWall(m, left, right)).toBe(true);
    expect(throughWall(m, left, p(left.x, left.y + 1))).toBe(false);
    expect(judge(left, p(left.x - 4, left.y), false)).toBe(true);
    // Through the wall: outside, and still outside on the far side, until back on the band.
    expect(judge(right, left, false)).toBe(false);
    expect(judge(p(right.x + 4, right.y), right, false)).toBe(false);
    expect(judge(m.pts[20], m.pts[19], true)).toBe(true);
    expect(judge(cellMid(0, 0), null, false)).toBe(true);
    // Off the maze altogether: outside.
    expect(judge(p(m.x0 - 30, m.y0 - 30), null, false)).toBe(false);
  });

  it('gives the same maze for the same round, and others for others', () => {
    expect(buildMaze(2, 5)).toEqual(buildMaze(2, 5));
    const shapes = new Set(ROUNDS.map((r) => JSON.stringify(buildMaze(1, r).walls)));
    expect(shapes.size).toBeGreaterThan(30);
  });

  it('can be drawn through, corner by corner, by a hand that stays in the corridors', () => {
    MAZE_LEVELS.forEach((_, level) => {
      for (const r of [0, 1, 2, 3]) {
        const m = buildMaze(level, r);
        const reach = Math.max(m.half * 2, m.half + 46);
        let idx = 0;
        let last: Pt | null = null;
        for (let i = 0; i < m.pts.length; i += 6) {
          for (const s of between(last, m.pts[i])) idx = follow(m.pts, idx, s, reach, m.half * 1.15).idx;
          last = m.pts[i];
        }
        for (const s of between(last, m.pts[m.pts.length - 1])) idx = follow(m.pts, idx, s, reach, m.half * 1.15).idx;
        expect(idx, `level ${level}, round ${r}`).toBe(m.pts.length - 1);
      }
    });
  });
});

describe('Kifestő', () => {
  it('asks less of the first level: a lower share coloured and bigger gaps allowed', () => {
    const [first, ...rest] = COLOUR_LEVELS;
    for (const lv of rest) {
      expect(first.need).toBeLessThan(lv.need);
      expect(first.patch).toBeGreaterThan(lv.patch);
    }
  });

  it('has a big picture library, every picture on its level, more parts level by level', () => {
    const all = COLOUR_LEVELS.flatMap((l) => l.pictures);
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(30);
    for (const id of all) expect(COLOUR_PICTURES[id], id).toBeDefined();
    const avg = COLOUR_LEVELS.map((l) => l.pictures.reduce((s, id) => s + COLOUR_PICTURES[id].parts.length, 0) / l.pictures.length);
    for (let i = 1; i < avg.length; i++) expect(avg[i]).toBeGreaterThan(avg[i - 1]);
    COLOUR_LEVELS.forEach((l, i) => i > 0 && expect(l.brush).toBeLessThan(COLOUR_LEVELS[i - 1].brush));
  });

  it('keeps every picture in its box, left of the crayons, and every part wide enough for the level\'s crayon', () => {
    const thin: string[] = [];
    COLOUR_LEVELS.forEach((lv, level) => {
      lv.pictures.forEach((_, r) => {
        const c = buildColour(level, r);
        for (const pt of c.parts)
          for (const q of pt.pts) {
            expect(q.x).toBeGreaterThanOrEqual(PIC_X - 1);
            expect(q.x).toBeLessThan(CRAYONS_X - 10);
            expect(q.y).toBeGreaterThanOrEqual(PIC_Y - 1);
            expect(q.y).toBeLessThanOrEqual(BOARD_H - PIC_Y + 1);
          }
        const cov = coverageGrid(c.parts);
        // Somewhere in every part, a crayon's width fits wholly inside it.
        const fit = Math.ceil((lv.brush * 0.8) / CELL);
        c.parts.forEach((pt, k) => {
          let fits = false;
          for (let j = fit; j < cov.rows - fit && !fits; j++)
            for (let i = fit; i < cov.cols - fit && !fits; i++) {
              if (cov.cell[j * cov.cols + i] !== k) continue;
              let all = true;
              for (let dj = -fit; dj <= fit && all; dj++) for (let di = -fit; di <= fit && all; di++) if (di * di + dj * dj <= fit * fit && cov.cell[(j + dj) * cov.cols + i + di] !== k) all = false;
              fits = all;
            }
          if (!fits) thin.push(`${c.picture.id}: ${pt.name}`);
        });
      });
    });
    expect(thin, 'parts too thin for the crayon').toEqual([]);
  });

  it('lets a careful crayon reach the share of every part that finishes it, and no less finishes it', () => {
    const short: string[] = [];
    COLOUR_LEVELS.forEach((lv, level) => {
      lv.pictures.forEach((_, r) => {
        const c = buildColour(level, r);
        const cov = coverageGrid(c.parts);
        const slack = lv.brush * 0.55;
        c.parts.forEach((pt, k) => {
          // Every point a stroke in this part may go and still count as inside, a cell apart.
          const done = new Uint8Array(cov.cell.length);
          let got = 0;
          const xs = pt.pts.map((q) => q.x);
          const ys = pt.pts.map((q) => q.y);
          for (let y = Math.min(...ys) - slack; y <= Math.max(...ys) + slack; y += CELL / 2)
            for (let x = Math.min(...xs) - slack; x <= Math.max(...xs) + slack; x += CELL / 2)
              if (inside(c.parts, k, p(x, y), slack)) got += colourAt(cov, done, p(x, y), lv.brush, k).get(k) ?? 0;
          if (!partDone(cov, done, k, got, lv.need)) short.push(`${c.picture.id}: ${pt.name} ${(got / cov.total[k]).toFixed(2)}`);
        });
      });
    });
    expect(short, 'parts a crayon cannot colour far enough').toEqual([]);
  }, 60_000);

  it('keeps a part waiting while a patch of it is white, even a small tip', () => {
    // The star: its middle and upper arms coloured, both lower tips left white.
    const c = ROUNDS.map((r) => buildColour(0, r)).find((x) => x.picture.id === 'star')!;
    expect(c.picture.id).toBe('star');
    const cov = coverageGrid(c.parts);
    const done = new Uint8Array(cov.cell.length);
    let got = 0;
    for (let y = 0; y < 430; y += CELL / 2) for (let x = 0; x < CRAYONS_X; x += CELL / 2) if (inside(c.parts, 0, p(x, y), c.brush * 0.55)) got += colourAt(cov, done, p(x, y), c.brush, 0).get(0) ?? 0;
    expect(got / cov.total[0]).toBeGreaterThan(c.need);
    expect(partDone(cov, done, 0, got, c.need)).toBe(false);
  });

  it('gives every picture of a level in turn, and the same picture for the same round', () => {
    const lv = COLOUR_LEVELS[2];
    const seen = new Set(lv.pictures.map((_, r) => buildColour(2, r).picture.id));
    expect(seen.size).toBe(lv.pictures.length);
    expect(buildColour(3, 11).picture.id).toBe(buildColour(3, 11).picture.id);
  });

  it('counts the colour inside its part, along the line too, and fills a part as it is coloured', () => {
    const c = buildColour(1, 0);
    const cov = coverageGrid(c.parts);
    const done = new Uint8Array(cov.cell.length);
    const k = 0;
    // A cell middle in part 0.
    const idx = Array.from(cov.cell).findIndex((x) => x === k);
    const at = p(PIC_X + ((idx % cov.cols) + 0.5) * CELL, PIC_Y + (Math.floor(idx / cov.cols) + 0.5) * CELL);
    expect(partAt(c.parts, at)).toBe(k);
    expect(inside(c.parts, k, at, 8)).toBe(true);
    expect(inside(c.parts, k, p(5, 5), 8)).toBe(false);
    const got = colourAt(cov, done, at, c.brush);
    expect(got.get(k)).toBeGreaterThan(0);
    // Coloured once, a cell is not counted again.
    expect(colourAt(cov, done, at, c.brush).size).toBe(0);
  });
});
