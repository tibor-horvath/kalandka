// Across the games: a task never comes twice running, guessing a button's place never pays, and the small
// levels still have enough different tasks.
import { describe, expect, it } from 'vitest';
import { ADD_LEVELS, buildAddRound } from '../worlds/garden/games/add/logic';
import { LEVELS as FLASH_LEVELS, buildFlashRound } from '../worlds/garden/games/flash/logic';
import { mixChoices } from '../worlds/garden/games/learn/logic';
import { PATTERN_LEVELS, buildGrowRound } from '../worlds/garden/games/patterns/logic';
import { POTS_LEVELS, buildPotsRound } from '../worlds/garden/games/pots/logic';
import { CODE_LEVELS, buildCodeRound } from '../worlds/robot/games/code';
import { MIRROR_LEVELS, buildMirrorRound } from '../worlds/robot/games/mirror';
import { SCALE_LEVELS, buildScaleRound } from '../worlds/robot/games/scale';
import { SORT_LEVELS, buildRound as buildSortRound } from '../worlds/robot/games/sort';
import { ACTIVITIES } from '../worlds/tower/games/activities';
import { DIGI_LEVELS, READ_LEVELS, SET_LEVELS, buildDigiRound, buildReadRound, buildSetRound } from '../worlds/tower/games/clock';
import { clockKey, taskKey } from '../worlds/tower/games/common';
import { DAY_LEVELS, buildDayRound } from '../worlds/tower/games/day';
import { SAND_LEVELS, buildSandRound } from '../worlds/tower/games/sand';
import { SEASON_LEVELS, buildSeasonRound } from '../worlds/tower/games/season';
import { SLEEP_LEVELS, buildSleepRound } from '../worlds/tower/games/sleep';

const ROUNDS = 300;

/** Each game: its level count, and the task a round shows as a child would tell it apart. */
const GAMES: [string, number, (level: number, round: number) => string][] = [
  ['Méhkas', ADD_LEVELS.length, (l, r) => { const t = buildAddRound(r, l); return `${t.a},${t.b}`; }],
  ['Villámszem', FLASH_LEVELS.length, (l, r) => `${buildFlashRound(r, l).count}`],
  ['Cserépbarátok', POTS_LEVELS.length, (l, r) => { const t = buildPotsRound(r, l); return `${t.total},${t.have}`; }],
  ['Óraállító', SET_LEVELS.length, (l, r) => clockKey(buildSetRound(l, r).target)],
  ['Hány óra?', READ_LEVELS.length, (l, r) => clockKey(buildReadRound(l, r).time)],
  ['Digitóra', DIGI_LEVELS.length, (l, r) => clockKey(buildDigiRound(l, r).time)],
  ['Napirend', DAY_LEVELS.length, (l, r) => taskKey(buildDayRound(l, r))],
  ['Évszakok', SEASON_LEVELS.length, (l, r) => taskKey(buildSeasonRound(l, r))],
  ['Kakukk alszik', SLEEP_LEVELS.length, (l, r) => { const t = buildSleepRound(l, r); return `${clockKey(t.from)}-${clockKey(t.to)}`; }],
  ['Homokóra', SAND_LEVELS.length, (l, r) => taskKey(buildSandRound(l, r))],
  ['Válogatógép', SORT_LEVELS.length, (l, r) => JSON.stringify(buildSortRound(l, r))]
];

describe('task variety', () => {
  it.each(GAMES)('%s never gives the same task twice running', (_, levels, task) => {
    for (let level = 0; level < levels; level++) {
      for (let r = 1; r < ROUNDS; r++) expect(task(level, r), `level ${level}, round ${r}`).not.toBe(task(level, r - 1));
    }
  });

  /** How often the right answer is on each of the number buttons (three, or four on the higher levels). */
  function places(answerAt: (round: number) => [number, number]): number[] {
    const at: number[] = [];
    for (let r = 0; r < ROUNDS; r++) {
      const [i, n] = answerAt(r);
      for (let k = at.length; k < n; k++) at.push(0);
      at[i]++;
    }
    return at.map((n) => n / ROUNDS);
  }

  it('puts the right number on any of the buttons, not mostly on one', () => {
    const checks: [string, (r: number) => [number, number]][] = [
      ...ADD_LEVELS.map((_, l): [string, (r: number) => [number, number]] => [`Méhkas ${l}`, (r) => { const t = buildAddRound(r, l); return [t.choices.indexOf(t.answer), t.choices.length]; }]),
      ...FLASH_LEVELS.slice(1).map((_, i): [string, (r: number) => [number, number]] => [`Villámszem ${i + 1}`, (r) => { const t = buildFlashRound(r, i + 1); return [t.choices.indexOf(t.count), t.choices.length]; }]),
      ...POTS_LEVELS.slice(1).map((_, i): [string, (r: number) => [number, number]] => [`Cserépbarátok ${i + 1}`, (r) => { const t = buildPotsRound(r, i + 1); return [t.choices.indexOf(t.need), t.choices.length]; }]),
      ['Számmagok', (r) => { const c = mixChoices(6 + (r % 10), r); return [c.indexOf(6 + (r % 10)), c.length]; }],
      ...SCALE_LEVELS.map((l, i) => [l, i] as const).filter(([l]) => l.mode === 'choose' || l.mode === 'difference').map(([l, i]): [string, (r: number) => [number, number]] => [`Mérleg ${l.name}`, (r) => { const t = buildScaleRound(i, r).tasks[0] as { choices: number[]; answer: number }; return [t.choices.indexOf(t.answer), t.choices.length]; }])
    ];
    for (const [name, answerAt] of checks) {
      const share = places(answerAt);
      // No place takes half (three buttons) or much more than its quarter (four); small answers can only stand first.
      expect(Math.max(...share), `${name}: ${share.map((s) => Math.round(s * 100)).join('/')}`).toBeLessThan(share.length === 4 ? 0.45 : 0.5);
    }
  });

  it('gives the higher number levels four buttons and the first ones three', () => {
    expect(buildAddRound(0, 0).choices).toHaveLength(3);
    expect(buildAddRound(0, ADD_LEVELS.findIndex((l) => l.name === '20-ig')).choices).toHaveLength(4);
    expect(buildAddRound(0, ADD_LEVELS.length - 1).choices).toHaveLength(4);
    expect(buildFlashRound(0, 0).choices).toHaveLength(3);
    expect(buildFlashRound(0, FLASH_LEVELS.length - 1).choices).toHaveLength(4);
    expect(buildPotsRound(0, 0).choices).toHaveLength(3);
    expect(buildPotsRound(0, POTS_LEVELS.findIndex((l) => l.name === 'Húszas barátok')).choices).toHaveLength(4);
    expect(buildSleepRound(SLEEP_LEVELS.findIndex((l) => l.halves), 0).choices).toHaveLength(4);
    expect(buildSleepRound(0, 0).choices).toHaveLength(3);
  });

  it('gives the growing bunches several rows and moves the answer between the buttons', () => {
    for (const step of [1, 2] as const) {
      const level = PATTERN_LEVELS.findIndex((l) => l.grow === step);
      const rows = new Set<string>();
      const at = [0, 0, 0];
      let before = '';
      for (let r = 0; r < 60; r++) {
        const g = buildGrowRound(level, r);
        const row = g.counts.join();
        expect(row, `round ${r}`).not.toBe(before);
        before = row;
        rows.add(row);
        at[g.choices.indexOf(g.answer)]++;
        expect(g.counts.length).toBeGreaterThanOrEqual(3);
      }
      expect(rows.size).toBeGreaterThanOrEqual(6);
      expect(at).toEqual([20, 20, 20]);
    }
  });

  it('keeps a code or a mirror task from coming twice in one round', () => {
    for (let r = 0; r < ROUNDS; r++) {
      const codes = buildCodeRound(0, r).tasks.map((t) => JSON.stringify(t.code));
      expect(new Set(codes).size).toBe(codes.length);
      const lamps = buildMirrorRound(0, r).tasks.map((t) => JSON.stringify(t));
      expect(new Set(lamps).size).toBe(lamps.length);
    }
    expect(CODE_LEVELS[0].tasks).toBeGreaterThan(1);
    expect(MIRROR_LEVELS[0].tasks).toBeGreaterThan(1);
  });

  it('has Homokóra pick from many things, so no one card is always the answer', () => {
    for (const span of ['pillanat', 'perc', 'óra'] as const) {
      expect(Object.values(ACTIVITIES).filter((a) => a.span === span).length).toBeGreaterThanOrEqual(6);
    }
    for (const mode of ['longest', 'shortest'] as const) {
      const level = SAND_LEVELS.findIndex((l) => l.mode === mode);
      const answers = new Set<string>();
      for (let r = 0; r < ROUNDS; r++) {
        const t = buildSandRound(level, r);
        if ('trio' in t) answers.add(t.trio[t.answer]);
      }
      expect(answers.size).toBeGreaterThanOrEqual(5);
    }
  });
});
