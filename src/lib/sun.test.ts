import { describe, expect, it } from 'vitest';
import { HOME, isDark, placeFor, sunTimes } from './sun';

/** Minutes between a computed time and a UTC hour:minute on the same day. */
const off = (d: Date | null, h: number, m: number) => {
  if (!d) throw new Error('no time');
  return Math.abs(d.getTime() - Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m)) / 60_000;
};

describe('sunrise and sunset in Budapest', () => {
  it('matches the almanac at midsummer and midwinter', () => {
    // 21 June 2026: sunrise 4:46, sunset 20:45 summer time (2:46 and 18:45 UTC).
    const june = sunTimes(new Date(2026, 5, 21, 12));
    expect(off(june.sunrise, 2, 46)).toBeLessThan(5);
    expect(off(june.sunset, 18, 45)).toBeLessThan(5);
    // 21 December 2026: sunrise 7:29, sunset 15:54 winter time (6:29 and 14:54 UTC).
    const dec = sunTimes(new Date(2026, 11, 21, 12));
    expect(off(dec.sunrise, 6, 29)).toBeLessThan(5);
    expect(off(dec.sunset, 14, 54)).toBeLessThan(5);
  });

  it('is dark after dusk and before dawn, light in between', () => {
    // These run in the test machine's time zone; UTC instants keep them true anywhere.
    expect(isDark(new Date(Date.UTC(2026, 11, 2, 17, 0)), HOME)).toBe(true); // 18:00 in Budapest, December
    expect(isDark(new Date(Date.UTC(2026, 11, 2, 11, 0)), HOME)).toBe(false); // noon
    expect(isDark(new Date(Date.UTC(2026, 5, 21, 17, 30)), HOME)).toBe(false); // 19:30 in June: still light
    expect(isDark(new Date(Date.UTC(2026, 5, 21, 20, 30)), HOME)).toBe(true); // 22:30 in June
  });
});

describe('where the device probably is', () => {
  it('takes a known time zone city, else the longitude of its standard time', () => {
    expect(placeFor('Europe/Budapest', 60)).toBe(HOME);
    expect(placeFor('Europe/London', 0).lng).toBeLessThan(0);
    expect(placeFor('Asia/Tokyo', 540)).toEqual({ lat: HOME.lat, lng: 135 });
    expect(placeFor(undefined, 60).lng).toBe(15);
  });

  it("gives a family in London its own evening, not Budapest's", () => {
    // 17:00 UTC on 2 December: dark in Budapest (18:00) and London (17:00, dusk about 16:35).
    const london = placeFor('Europe/London', 0);
    expect(isDark(new Date(Date.UTC(2026, 11, 2, 16, 10)), HOME)).toBe(true);
    expect(isDark(new Date(Date.UTC(2026, 11, 2, 16, 10)), london)).toBe(false);
  });
});
