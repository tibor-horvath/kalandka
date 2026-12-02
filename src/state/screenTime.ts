import type { Progress } from './progress';

// Daily screen-time limit and rest rules set in the parents' area.
// Only active play counts (app visible, parents' area closed); the count starts again each day.

/** Minutes per day; 0 means no limit. */
export const LIMIT_OPTIONS = [0, 5, 10, 15, 20, 30, 45, 60];
/** A weekday's limit in "Napokra bontva" meaning 0 minutes: no play that day (0 itself means no limit). */
export const NO_PLAY_DAY = -1;
/** The choices for one weekday: no limit, no play, then the minutes. */
export const DAY_LIMIT_OPTIONS = [0, NO_PLAY_DAY, ...LIMIT_OPTIONS.slice(1)];
/** Evening rest can start at these hours; it lasts until the play start, or MORNING_HOUR when there is none. */
export const EVENING_OPTIONS = [17, 18, 19, 20, 21];
export const MORNING_HOUR = 7;
/** "Ettől lehet játszani": the hour play opens each day; 0 means any time. */
export const PLAY_FROM_OPTIONS = [0, 6, 7, 8, 9, 10, 12, 14, 15, 16];
/** Show the "2 more minutes" warning from this many seconds left. */
export const WARN_SECONDS = 120;
/** After the limit, a child in the middle of a task gets this long to finish it. */
export const GRACE_SECONDS = 120;
/** What the "+5 perc ma" and "+10 perc ma" buttons add, in minutes. */
export const BONUS_OPTIONS = [5, 10];
/** Default bonus: "+10 perc ma". */
export const BONUS_SECONDS = 600;
/** Days of play history kept for the weekly chart. */
export const HISTORY_DAYS = 14;

/** Local calendar day, e.g. "2026-10-12". */
export function today(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** A new day starts from zero. */
export function rollDay(p: Progress, day: string): Progress {
  return p.playDate === day ? p : { ...p, playDate: day, playSeconds: 0, bonusSeconds: 0 };
}

/** Keeps the newest HISTORY_DAYS days. Day keys sort as dates. */
function prune(history: Record<string, number>): Record<string, number> {
  const keys = Object.keys(history).sort();
  return Object.fromEntries(keys.slice(-HISTORY_DAYS).map((k) => [k, history[k]]));
}

/** The play clock looks at the time this often, in seconds. */
export const TICK_SECONDS = 5;

/**
 * Whole seconds played in a gap between two looks at the clock, and how much of the gap they use up (the rest
 * carries to the next look). A gap far longer than a tick means the tablet slept: it counts as one tick.
 */
export function playedIn(gapMs: number): { seconds: number; usedMs: number } {
  if (gapMs > TICK_SECONDS * 3000) return { seconds: TICK_SECONDS, usedMs: gapMs };
  const seconds = Math.max(0, Math.floor(gapMs / 1000));
  return { seconds, usedMs: seconds * 1000 };
}

export function addPlay(p: Progress, seconds: number, day: string): Progress {
  const q = rollDay(p, day);
  const history = prune({ ...q.playHistory, [day]: (q.playHistory[day] ?? 0) + seconds });
  return { ...q, playSeconds: q.playSeconds + seconds, playHistory: history };
}

/** "+5 / +10 perc ma": more time today, and it lifts a "Pihenő most" set earlier today. */
export function addBonus(p: Progress, day: string, seconds = BONUS_SECONDS): Progress {
  const q = rollDay(p, day);
  return { ...q, bonusSeconds: q.bonusSeconds + seconds, restDay: q.restDay === day ? '' : q.restDay };
}

/** "Pihenő most": no more play today. */
export function restNow(p: Progress, day: string): Progress {
  return { ...p, restDay: day };
}

export function playedToday(p: Progress, day: string): number {
  return p.playDate === day ? p.playSeconds : 0;
}

/** Parents set no play for this weekday ("0 perc"). */
export function isNoPlayDay(p: Progress, day: string): boolean {
  return limitFor(p, day) === NO_PLAY_DAY;
}

/** Weekday of a local day key, as Date.getDay() counts it: 0 is Sunday. */
export function weekdayOf(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** The day's limit in minutes (0 = no limit, NO_PLAY_DAY = no play): the weekday's own when parents set one per day, else the everyday one. */
export function limitFor(p: Progress, day: string): number {
  return p.dayLimits?.[weekdayOf(day)] ?? p.screenLimitMin;
}

/** "Napokra bontva" on: every weekday starts from the everyday limit. Off: back to one limit for all days. */
export function splitByDay(p: Progress, on: boolean): Progress {
  return { ...p, dayLimits: on ? Array.from({ length: 7 }, () => p.screenLimitMin) : null };
}

export function setDayLimit(p: Progress, weekday: number, minutes: number): Progress {
  const days = p.dayLimits ?? Array.from({ length: 7 }, () => p.screenLimitMin);
  return { ...p, dayLimits: days.map((m, i) => (i === weekday ? minutes : m)) };
}

/** Today's whole play time in seconds, the limit plus any bonus; Infinity when there is no limit. */
export function allowanceSeconds(p: Progress, day: string): number {
  const limit = limitFor(p, day);
  if (!limit) return Infinity;
  const bonus = p.playDate === day ? p.bonusSeconds : 0;
  // A day without play still takes the extra time a parent grants.
  return Math.max(0, limit) * 60 + bonus;
}

/** Seconds of play left today; Infinity when there is no limit. "Pihenő most" makes it 0. */
export function remainingSeconds(p: Progress, day: string): number {
  if (p.restDay === day) return 0;
  return Math.max(0, allowanceSeconds(p, day) - playedToday(p, day));
}

/**
 * Outside the hours play is allowed: 'night' during evening rest (from its hour until morning, or until the play
 * start when that is later), 'early' in the daytime before the play start; null when play is allowed.
 */
export function quietTime(p: Progress, now = new Date()): 'night' | 'early' | null {
  const h = now.getHours();
  if (p.eveningRest && h >= p.eveningFrom) return 'night';
  const opens = p.playFrom || (p.eveningRest ? MORNING_HOUR : 0);
  if (h >= opens) return null;
  return p.eveningRest && h < MORNING_HOUR ? 'night' : 'early';
}

/**
 * Seconds until evening rest starts today; Infinity when it is off or has already started. The play clock warns
 * against the nearer of this and the day's time left, so evening rest never ends play without the two-minute warning.
 */
export function secondsToEveningRest(p: Progress, now = new Date()): number {
  if (!p.eveningRest || quietTime(p, now) !== null) return Infinity;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), p.eveningFrom);
  const seconds = Math.ceil((start.getTime() - now.getTime()) / 1000);
  return seconds > 0 ? seconds : Infinity;
}

/**
 * Which quiet time the rest screen speaks of. Evening rest always does ("Jó éjszakát!"), whether or not the child
 * still had time today. The wait for the play start only does while time is left: with today's time used up or
 * "Pihenő most" pressed, "15 órakor újra várlak" would promise play that is not coming.
 */
export function restQuiet(quiet: 'night' | 'early' | null, remaining: number): 'night' | 'early' | null {
  return quiet === 'night' || remaining > 0 ? quiet : null;
}

/** Evening rest or before the play start: no play now. */
export function isEveningRest(p: Progress, now = new Date()): boolean {
  return quietTime(p, now) !== null;
}

export interface DayPlay {
  day: string;
  /** Short Hungarian weekday: H, K, Sze, Cs, P, Szo, V. */
  label: string;
  minutes: number;
}

const WEEKDAYS = ['V', 'H', 'K', 'Sze', 'Cs', 'P', 'Szo'];
/** Full Hungarian weekday names, Monday first as Hungarian calendars show them, with Date.getDay() numbers. */
export const WEEK: readonly { day: number; name: string; on: string }[] = [
  { day: 1, name: 'Hétfő', on: 'Hétfőn' },
  { day: 2, name: 'Kedd', on: 'Kedden' },
  { day: 3, name: 'Szerda', on: 'Szerdán' },
  { day: 4, name: 'Csütörtök', on: 'Csütörtökön' },
  { day: 5, name: 'Péntek', on: 'Pénteken' },
  { day: 6, name: 'Szombat', on: 'Szombaton' },
  { day: 0, name: 'Vasárnap', on: 'Vasárnap' }
];

/** The day key `n` days after `day`. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

/**
 * When the rest screen says play comes back ("… újra várlak!"), so it never promises a day parents set to "0 perc".
 * `why`: 'early' before today's play start, 'night' in evening rest, 'done' when today's time is used up or today has
 * no play. `words` is e.g. "Reggel", "Holnap", "Pénteken", or "15 órakor" for later today; another day never gets an
 * hour ("Holnap 8 órakor" is not said). `nextMorning` is true
 * when play really is back after one night's sleep (the "Alvás → Reggel → Játék" picture).
 */
export function comeBack(p: Progress, why: 'early' | 'night' | 'done', now = new Date()): { words: string; nextMorning: boolean } {
  const day = today(now);
  const first = why === 'early' || (why === 'night' && now.getHours() < 12) ? day : addDays(day, 1);
  const ahead = Array.from({ length: 7 }, (_, i) => i).find((i) => !isNoPlayDay(p, addDays(first, i)));
  if (ahead === undefined) return { words: 'Máskor', nextMorning: false };
  const target = addDays(first, ahead);
  const nextMorning = why !== 'early' && ahead === 0;
  if (why === 'night' && nextMorning && p.playFrom < 12) return { words: 'Reggel', nextMorning };
  const days = Array.from({ length: 8 }, (_, i) => i).find((i) => addDays(day, i) === target) ?? 0;
  if (days === 0) return { words: why === 'early' && p.playFrom ? `${p.playFrom} órakor` : 'Később', nextMorning };
  const when = days === 1 ? 'Holnap' : days === 2 ? 'Holnapután' : (WEEK.find((w) => w.day === weekdayOf(target))?.on ?? 'Később');
  return { words: when, nextMorning };
}

/** The last seven days, oldest first, today last. */
export function lastSevenDays(p: Progress, now = new Date()): DayPlay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    const key = today(d);
    return { day: key, label: WEEKDAYS[d.getDay()], minutes: Math.round((p.playHistory[key] ?? 0) / 60) };
  });
}

/** "12 perc"; under a minute shows as "kevesebb mint 1 perc". */
export function formatMinutes(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return m < 1 ? 'kevesebb mint 1 perc' : `${m} perc`;
}

/** "ma", "tegnap", "5 napja" for the last day with play in the history; null if none is kept. */
export function lastPlayed(p: Progress, now = new Date()): string | null {
  const days = Object.keys(p.playHistory).filter((k) => p.playHistory[k] > 0).sort();
  const last = days.at(-1);
  if (!last) return null;
  const [y, m, d] = last.split('-').map(Number);
  const ago = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(y, m - 1, d).getTime()) / 86_400_000);
  return ago <= 0 ? 'ma' : ago === 1 ? 'tegnap' : `${ago} napja`;
}
