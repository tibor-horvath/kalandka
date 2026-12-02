import { describe, expect, it } from 'vitest';
import { litPath, moonPhase } from './moon';

describe('moon phase', () => {
  it('is dark at a known new moon and full at a known full moon', () => {
    // New moon of the April 2024 solar eclipse, and the full moon after it.
    expect(moonPhase(new Date(Date.UTC(2024, 3, 8, 18, 21))).lit).toBeLessThan(0.02);
    expect(moonPhase(new Date(Date.UTC(2024, 3, 23, 23, 49))).lit).toBeGreaterThan(0.98);
  });

  // The average cycle drifts up to about half a day from the real moon: a quarter shows 40–60 % lit.
  it('grows after new moon and shrinks after full moon', () => {
    const firstQuarter = moonPhase(new Date(Date.UTC(2024, 3, 15, 19, 13)));
    expect(firstQuarter.waxing).toBe(true);
    expect(Math.abs(firstQuarter.lit - 0.5)).toBeLessThan(0.1);
    const lastQuarter = moonPhase(new Date(Date.UTC(2024, 4, 1, 11, 27)));
    expect(lastQuarter.waxing).toBe(false);
    expect(Math.abs(lastQuarter.lit - 0.5)).toBeLessThan(0.1);
  });

  it('draws the lit side on the right while growing, on the left while shrinking, and nothing at new moon', () => {
    expect(litPath({ cycle: 0.1, lit: 0.1, waxing: true }, 100, 100, 50)).toMatch(/^M100 50 A50 50 0 0 1 100 150 /);
    expect(litPath({ cycle: 0.9, lit: 0.1, waxing: false }, 100, 100, 50)).toMatch(/^M100 50 A50 50 0 0 0 100 150 /);
    expect(litPath({ cycle: 0, lit: 0, waxing: true }, 100, 100, 50)).toBe('');
  });
});
