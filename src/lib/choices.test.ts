import { describe, expect, it } from 'vitest';
import { freshTask, spreadChoices } from './choices';
import { rng } from './rng';

describe('spreadChoices', () => {
  it('puts the right answer first, in the middle and last about equally often', () => {
    const rand = rng(7);
    const at = [0, 0, 0];
    for (let i = 0; i < 3000; i++) {
      const choices = spreadChoices(10, [8, 9, 11, 12], rand);
      expect(choices).toEqual([...choices].sort((a, b) => a - b));
      expect(new Set(choices).size).toBe(3);
      at[choices.indexOf(10)]++;
    }
    for (const n of at) expect(n / 3000).toBeGreaterThan(0.28);
  });

  it('keeps to the wrong answers it is given, even at the edge', () => {
    const rand = rng(3);
    for (let i = 0; i < 50; i++) expect(spreadChoices(1, [2, 3], rand)).toEqual([1, 2, 3]);
  });

  it('takes the most telling wrong answers first when asked to', () => {
    const rand = rng(5);
    for (let i = 0; i < 50; i++) {
      const choices = spreadChoices(6, [5, 7, 4, 8], rand, true);
      expect(choices.filter((n) => n < 6).every((n) => n >= 4)).toBe(true);
      if (choices.indexOf(6) === 1) expect(choices).toEqual([5, 6, 7]);
    }
  });
});

describe('freshTask', () => {
  // Three tasks only, so a plain draw repeats itself often.
  const make = (round: number) => Math.floor(rng(round + 1)() * 3);
  const key = String;

  it('never gives the same task twice running', () => {
    let before = freshTask(0, make, key, 'three');
    for (let r = 1; r < 500; r++) {
      const task = freshTask(r, make, key, 'three');
      expect(task).not.toBe(before);
      before = task;
    }
  });

  it('keeps a round as it was unless it would repeat, so printed pages mostly stay the same', () => {
    for (let r = 1; r < 200; r++) if (make(r) !== freshTask(r - 1, make, key, 'three')) expect(freshTask(r, make, key, 'three')).toBe(make(r));
  });

  it('never repeats far along a game either', () => {
    let before = freshTask(99_990, make, key, 'three');
    for (let r = 99_991; r < 100_100; r++) {
      const task = freshTask(r, make, key, 'three');
      expect(task).not.toBe(before);
      before = task;
    }
  });
});
