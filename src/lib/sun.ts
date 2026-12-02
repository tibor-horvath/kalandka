// When it gets dark and light again, for the rest screen's night sky. Browsers do not report sunrise or sunset, and
// asking a child's device for its location is not worth it for a picture, so the times are worked out offline for a
// city picked from the device's time zone (see `here`): anywhere in Hungary they are within about a quarter of an
// hour of Budapest's, and a family abroad gets their own country's evening.

export interface Place {
  lat: number;
  lng: number;
}

/** Budapest. */
export const HOME: Place = { lat: 47.4979, lng: 19.0402 };

/** A city for the time zones Hungarian families are most likely to live in; others fall back to `fromOffset`. */
const ZONES: Record<string, Place> = {
  'Europe/Budapest': HOME,
  'Europe/Vienna': { lat: 48.21, lng: 16.37 },
  'Europe/Bratislava': { lat: 48.15, lng: 17.11 },
  'Europe/Prague': { lat: 50.08, lng: 14.44 },
  'Europe/Bucharest': { lat: 46.77, lng: 23.6 },
  'Europe/Belgrade': { lat: 45.27, lng: 19.83 },
  'Europe/Zagreb': { lat: 45.81, lng: 15.98 },
  'Europe/Ljubljana': { lat: 46.06, lng: 14.51 },
  'Europe/Kyiv': { lat: 48.62, lng: 22.3 },
  'Europe/Kiev': { lat: 48.62, lng: 22.3 },
  'Europe/Uzhgorod': { lat: 48.62, lng: 22.3 },
  'Europe/Berlin': { lat: 52.52, lng: 13.4 },
  'Europe/Munich': { lat: 48.14, lng: 11.58 },
  'Europe/Zurich': { lat: 47.38, lng: 8.54 },
  'Europe/Amsterdam': { lat: 52.37, lng: 4.9 },
  'Europe/Brussels': { lat: 50.85, lng: 4.35 },
  'Europe/Paris': { lat: 48.86, lng: 2.35 },
  'Europe/London': { lat: 51.51, lng: -0.13 },
  'Europe/Dublin': { lat: 53.35, lng: -6.26 },
  'Europe/Madrid': { lat: 40.42, lng: -3.7 },
  'Europe/Lisbon': { lat: 38.72, lng: -9.14 },
  'Europe/Rome': { lat: 41.9, lng: 12.5 },
  'Europe/Copenhagen': { lat: 55.68, lng: 12.57 },
  'Europe/Stockholm': { lat: 59.33, lng: 18.07 },
  'Europe/Oslo': { lat: 59.91, lng: 10.75 },
  'Europe/Helsinki': { lat: 60.17, lng: 24.94 },
  'Europe/Warsaw': { lat: 52.23, lng: 21.01 },
  'Europe/Athens': { lat: 37.98, lng: 23.73 },
  'America/New_York': { lat: 40.71, lng: -74.01 },
  'America/Toronto': { lat: 43.65, lng: -79.38 },
  'America/Chicago': { lat: 41.88, lng: -87.63 },
  'America/Los_Angeles': { lat: 34.05, lng: -118.24 },
  'Australia/Sydney': { lat: -33.87, lng: 151.21 }
};

/**
 * An unknown zone: the longitude its standard time is set for (15° an hour), at Budapest's latitude, which is close
 * enough for most of Europe and North America.
 */
export function fromOffset(standardOffsetMinutes: number): Place {
  return { lat: HOME.lat, lng: (standardOffsetMinutes / 60) * 15 };
}

/** The place for a time zone name and its standard UTC offset in minutes (east positive). */
export function placeFor(timeZone: string | undefined, standardOffsetMinutes: number): Place {
  return (timeZone && ZONES[timeZone]) || fromOffset(standardOffsetMinutes);
}

let cached: Place | null = null;

/** Where this device probably is, from its time zone: no location is asked for. */
export function here(): Place {
  if (cached) return cached;
  let zone: string | undefined;
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    zone = undefined;
  }
  // Standard time: the larger of January's and July's offsets west, so summer time does not shift the place.
  const y = new Date().getFullYear();
  const standard = -Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  cached = placeFor(zone, standard);
  return cached;
}

/** The sun's centre 6° below the horizon: civil dawn and dusk, when it is light or dark enough to see the sky change. */
const CIVIL_ZENITH = 96;
/** The sun's upper edge on the horizon, refraction included: sunrise and sunset. */
const SUNSET_ZENITH = 90.833;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (x: number, n: number) => ((x % n) + n) % n;

/**
 * The moment of a sun event on the local calendar day of `date` (the sunrise equation of the Almanac for Computers,
 * good to a minute or two). Null on a day the sun never gets that high or low there (not in Hungary).
 */
export function sunEvent(date: Date, rising: boolean, zenith = SUNSET_ZENITH, at = HOME): Date | null {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - start.getTime()) / 86_400_000);
  const lngHour = at.lng / 15;
  const t = dayOfYear + ((rising ? 6 : 18) - lngHour) / 24;
  const m = 0.9856 * t - 3.289;
  const l = wrap(m + 1.916 * Math.sin(rad(m)) + 0.02 * Math.sin(rad(2 * m)) + 282.634, 360);
  let ra = wrap(deg(Math.atan(0.91764 * Math.tan(rad(l)))), 360);
  ra = (ra + Math.floor(l / 90) * 90 - Math.floor(ra / 90) * 90) / 15;
  const sinDec = 0.39782 * Math.sin(rad(l));
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(rad(zenith)) - sinDec * Math.sin(rad(at.lat))) / (cosDec * Math.cos(rad(at.lat)));
  if (cosH > 1 || cosH < -1) return null;
  const h = (rising ? 360 - deg(Math.acos(cosH)) : deg(Math.acos(cosH))) / 15;
  const ut = wrap(h + ra - 0.06571 * t - 6.622 - lngHour, 24);
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) + ut * 3_600_000);
}

/** Sunrise and sunset on the local day of `date`. */
export function sunTimes(date = new Date(), at = HOME): { sunrise: Date | null; sunset: Date | null } {
  return { sunrise: sunEvent(date, true, SUNSET_ZENITH, at), sunset: sunEvent(date, false, SUNSET_ZENITH, at) };
}

/** Dark outside: after civil dusk or before civil dawn. In Budapest about 16:30–7:00 in December, 21:20–4:10 in June. */
export function isDark(now = new Date(), at: Place = here()): boolean {
  const dawn = sunEvent(now, true, CIVIL_ZENITH, at);
  const dusk = sunEvent(now, false, CIVIL_ZENITH, at);
  if (!dawn || !dusk) return false;
  return now < dawn || now >= dusk;
}
