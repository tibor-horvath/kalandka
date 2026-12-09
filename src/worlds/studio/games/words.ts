import type { GuideLine } from '../../../components/round';
import type { Mood, Tone } from '../../../lib/types';

// Pötty's lines that every Festőműhely game shares: where to start, the call back to the line, and the praise at the
// end, which names how steady the line was (never a number: the stars say it).

export const say = (text: string, speech = text, mood: Mood = 'smile', tone: Tone = 'plain'): GuideLine => ({ text, speech, mood, tone });

/** The finger went down too far from where the line goes on. */
export const START_HERE = (where: string): GuideLine => say(`Kezdd ${where}!`, `Tedd az ujjad ${where}, onnan indulunk.`, 'think');

/** The finger wandered off: the line waits where it left it. */
export const COME_BACK = (back: string): GuideLine => say(`Gyere vissza ${back}!`, `Hoppá, itt várok. Gyere vissza ${back}!`, 'think', 'oops');

/** Untouched for a while: Pötty shows the way once. */
export const SHOWN = say('Nézd, merre megy! Most te jössz.', 'Nézd, megmutatom, merre megy. Most te jössz!');

/** The finished line, by its stars. */
export function doneLine(stars: 1 | 2 | 3, what: string): GuideLine {
  if (stars === 3) return say(`Csodás! Végig ${what} maradtál.`, `Csodás! Szinte végig ${what} maradtál. Nagyon ügyes a kezed!`, 'cheer', 'good');
  if (stars === 2) return say(`Ügyes! Szépen ${what} maradtál.`, `Ügyes vagy! Majdnem végig ${what} maradtál.`, 'cheer', 'good');
  return say('Kész! Legközelebb lassan, figyelve!', `Kész! Végigértél. Legközelebb lassabban, és próbálj ${what} maradni.`, 'smile', 'plain');
}

/** "három csillag": the stars as words, for screen readers. */
export const starWords = (n: number) => `${['nulla', 'egy', 'két', 'három'][n]} csillag`;
