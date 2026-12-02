import { describe, expect, it } from 'vitest';
import { DEFAULT_PROGRESS } from './progress';
import { BONUS_SECONDS, NO_PLAY_DAY, comeBack, isNoPlayDay, restQuiet, secondsToEveningRest, addBonus, addPlay, formatMinutes, isEveningRest, lastSevenDays, limitFor, playedIn, playedToday, quietTime, remainingSeconds, restNow, setDayLimit, splitByDay, today } from './screenTime';

const DAY = '2026-10-12';
const NEXT = '2026-10-13';

describe('screen time', () => {
  it('counts the time between two looks at the clock, carrying the part of a second', () => {
    expect(playedIn(5000)).toEqual({ seconds: 5, usedMs: 5000 });
    // Leaving a game halfway through a tick still counts what was played.
    expect(playedIn(3700)).toEqual({ seconds: 3, usedMs: 3000 });
    expect(playedIn(400)).toEqual({ seconds: 0, usedMs: 0 });
    // A tablet that slept for an hour counts one tick, not the hour.
    expect(playedIn(3_600_000)).toEqual({ seconds: 5, usedMs: 3_600_000 });
  });


  it('formats the local day', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('has a 15-minute limit by default', () => {
    expect(remainingSeconds(DEFAULT_PROGRESS, DAY)).toBe(15 * 60);
  });

  it('counts down from the daily limit', () => {
    let p = { ...DEFAULT_PROGRESS, screenLimitMin: 15 };
    p = addPlay(p, 300, DAY);
    expect(playedToday(p, DAY)).toBe(300);
    expect(remainingSeconds(p, DAY)).toBe(600);
    p = addPlay(p, 900, DAY);
    expect(remainingSeconds(p, DAY)).toBe(0);
  });

  it('starts again on a new day, bonus included', () => {
    let p = addBonus(addPlay({ ...DEFAULT_PROGRESS, screenLimitMin: 10 }, 600, DAY), DAY);
    expect(remainingSeconds(p, DAY)).toBe(BONUS_SECONDS);
    expect(remainingSeconds(p, NEXT)).toBe(600);
    p = addPlay(p, 5, NEXT);
    expect(p.bonusSeconds).toBe(0);
    expect(playedToday(p, NEXT)).toBe(5);
  });

  it('adds ten minutes for today', () => {
    const p = addBonus(addPlay({ ...DEFAULT_PROGRESS, screenLimitMin: 10 }, 600, DAY), DAY);
    expect(remainingSeconds(p, DAY)).toBe(600);
  });

  it('adds five minutes for today', () => {
    const p = addBonus(addPlay({ ...DEFAULT_PROGRESS, screenLimitMin: 5 }, 300, DAY), DAY, 300);
    expect(remainingSeconds(p, DAY)).toBe(300);
  });

  it('keeps a per-day history for the weekly chart, at most two weeks', () => {
    let p = { ...DEFAULT_PROGRESS };
    for (let d = 1; d <= 20; d++) p = addPlay(p, 60 * d, `2026-10-${String(d).padStart(2, '0')}`);
    expect(Object.keys(p.playHistory)).toHaveLength(14);
    expect(p.playHistory['2026-10-20']).toBe(1200);
    const week = lastSevenDays(p, new Date(2026, 9, 20));
    expect(week.map((d) => d.minutes)).toEqual([14, 15, 16, 17, 18, 19, 20]);
    expect(week[6].label).toBe('K');
  });

  it('"Pihenő most" ends play for today, and extra time lifts it', () => {
    let p = restNow({ ...DEFAULT_PROGRESS, screenLimitMin: 0 }, DAY);
    expect(remainingSeconds(p, DAY)).toBe(0);
    expect(remainingSeconds(p, NEXT)).toBe(Infinity);
    p = addBonus(p, DAY);
    expect(remainingSeconds(p, DAY)).toBe(Infinity);
  });

  it('evening rest runs from the chosen hour until 7 in the morning', () => {
    const p = { ...DEFAULT_PROGRESS, eveningRest: true, eveningFrom: 19 };
    expect(isEveningRest(p, new Date(2026, 9, 12, 18, 59))).toBe(false);
    expect(isEveningRest(p, new Date(2026, 9, 12, 19, 0))).toBe(true);
    expect(isEveningRest(p, new Date(2026, 9, 13, 6, 30))).toBe(true);
    expect(isEveningRest(p, new Date(2026, 9, 13, 7, 0))).toBe(false);
    expect(isEveningRest({ ...p, eveningRest: false }, new Date(2026, 9, 12, 21, 0))).toBe(false);
  });

  it('splits the limit by weekday, starting from the everyday one', () => {
    // 2026-10-12 is a Monday, 2026-10-17 a Saturday.
    let p = splitByDay({ ...DEFAULT_PROGRESS, screenLimitMin: 15 }, true);
    expect(p.dayLimits).toEqual([15, 15, 15, 15, 15, 15, 15]);
    p = setDayLimit(p, 6, 45);
    expect(limitFor(p, DAY)).toBe(15);
    expect(limitFor(p, '2026-10-17')).toBe(45);
    expect(remainingSeconds(addPlay(p, 900, '2026-10-17'), '2026-10-17')).toBe(30 * 60);
    p = setDayLimit(p, 1, 0);
    expect(remainingSeconds(p, DAY)).toBe(Infinity);
    // "0 perc": no play that day, though extra time from a parent still counts.
    p = setDayLimit(p, 1, NO_PLAY_DAY);
    expect(isNoPlayDay(p, DAY)).toBe(true);
    expect(remainingSeconds(p, DAY)).toBe(0);
    expect(remainingSeconds(addBonus(p, DAY, 300), DAY)).toBe(300);
    p = splitByDay(p, false);
    expect(p.dayLimits).toBeNull();
    expect(limitFor(p, '2026-10-17')).toBe(15);
  });

  it('keeps play closed before the hour parents chose', () => {
    const p = { ...DEFAULT_PROGRESS, playFrom: 15 };
    expect(quietTime(p, new Date(2026, 9, 12, 14, 59))).toBe('early');
    expect(quietTime(p, new Date(2026, 9, 12, 15, 0))).toBeNull();
    expect(quietTime(p, new Date(2026, 9, 12, 23, 0))).toBeNull();
    expect(quietTime({ ...DEFAULT_PROGRESS, playFrom: 0 }, new Date(2026, 9, 12, 5, 0))).toBeNull();
    // With evening rest the night runs on to the morning, then it is the daytime wait.
    const both = { ...p, eveningRest: true, eveningFrom: 19 };
    expect(quietTime(both, new Date(2026, 9, 12, 20, 0))).toBe('night');
    expect(quietTime(both, new Date(2026, 9, 13, 6, 0))).toBe('night');
    expect(quietTime(both, new Date(2026, 9, 13, 9, 0))).toBe('early');
    expect(isEveningRest(both, new Date(2026, 9, 13, 16, 0))).toBe(false);
  });

  it('names the next day with play on the rest screen, skipping days set to 0 perc', () => {
    // 2026-10-12 is a Monday.
    let p = splitByDay({ ...DEFAULT_PROGRESS, screenLimitMin: 15 }, true);
    const monEvening = new Date(2026, 9, 12, 20, 0);
    expect(comeBack(p, 'done', monEvening)).toEqual({ words: 'Holnap', nextMorning: true });
    expect(comeBack(p, 'night', monEvening)).toEqual({ words: 'Reggel', nextMorning: true });
    expect(comeBack(p, 'night', new Date(2026, 9, 13, 5, 0))).toEqual({ words: 'Reggel', nextMorning: true });
    p = setDayLimit(p, 2, NO_PLAY_DAY);
    expect(comeBack(p, 'done', monEvening)).toEqual({ words: 'Holnapután', nextMorning: false });
    expect(comeBack(p, 'night', monEvening)).toEqual({ words: 'Holnapután', nextMorning: false });
    p = setDayLimit(p, 3, NO_PLAY_DAY);
    expect(comeBack(p, 'done', monEvening).words).toBe('Csütörtökön');
    // Another day never gets an hour.
    expect(comeBack({ ...p, playFrom: 8 }, 'done', monEvening).words).toBe('Csütörtökön');
    expect(comeBack({ ...p, playFrom: 8 }, 'night', new Date(2026, 9, 11, 22, 0)).words).toBe('Reggel');
    expect(comeBack({ ...p, playFrom: 15 }, 'early', new Date(2026, 9, 12, 9, 0))).toEqual({ words: '15 órakor', nextMorning: false });
    expect(comeBack({ ...p, playFrom: 15 }, 'night', new Date(2026, 9, 11, 22, 0)).words).toBe('Holnap');
    const never = { ...p, dayLimits: Array.from({ length: 7 }, () => NO_PLAY_DAY) };
    expect(comeBack(never, 'done', monEvening).words).toBe('Máskor');
  });

  it('counts down to evening rest so play never ends without the warning', () => {
    const p = { ...DEFAULT_PROGRESS, eveningRest: true, eveningFrom: 19 };
    expect(secondsToEveningRest(p, new Date(2026, 9, 12, 18, 58, 0))).toBe(120);
    expect(secondsToEveningRest(p, new Date(2026, 9, 12, 12, 0))).toBe(7 * 3600);
    expect(secondsToEveningRest(p, new Date(2026, 9, 12, 19, 30))).toBe(Infinity);
    expect(secondsToEveningRest({ ...p, eveningRest: false }, new Date(2026, 9, 12, 18, 58))).toBe(Infinity);
    // Before the play start it is already quiet: nothing to count down to.
    expect(secondsToEveningRest({ ...p, playFrom: 15 }, new Date(2026, 9, 12, 9, 0))).toBe(Infinity);
  });

  it("says good night in evening rest even when the day's time is used up", () => {
    expect(restQuiet('night', 0)).toBe('night');
    expect(restQuiet('night', 300)).toBe('night');
    expect(restQuiet('early', 300)).toBe('early');
    expect(restQuiet('early', 0)).toBeNull();
    expect(restQuiet(null, 0)).toBeNull();
  });

  it('shows whole minutes', () => {
    expect(formatMinutes(30)).toBe('kevesebb mint 1 perc');
    expect(formatMinutes(725)).toBe('12 perc');
  });
});
