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

/**
 * The finished line, by its stars. A one-star line is still a finished one: it hears that first, then one concrete
 * tip for the game (`tip`, "A kanyaroknál lassíts egy kicsit."), as help for the next time and never as blame.
 * `lead` is how the finish is named ("Végigértél!", or "Kész a kép!" for a picture).
 */
export function doneLine(stars: 1 | 2 | 3, what: string, tip: string, lead = 'Végigértél!'): GuideLine {
  if (stars === 3) return say(`Csodás! Végig ${what} maradtál.`, `Csodás! Szinte végig ${what} maradtál. Nagyon ügyes a kezed!`, 'cheer', 'good');
  if (stars === 2) return say(`Ügyes! Szépen ${what} maradtál.`, `Ügyes vagy! Majdnem végig ${what} maradtál.`, 'cheer', 'good');
  return say(`${lead} ${tip}`, `${lead} Kitartottál a végéig. ${tip}`, 'smile', 'good');
}

/** Each game's one-star tip (see doneLine). */
export const TIPS = {
  road: 'A kanyaroknál lassíts egy kicsit.',
  lines: 'Lassan haladj, és nézd a pöttyöket.',
  cut: 'Lassan vágj, akkor az olló a vonalon marad.',
  dots: 'Nézd meg a következő pontot, és egyenesen menj oda.',
  maze: 'A falnál fordulj meg, ne menj át rajta.',
  colour: 'A vonal mellett lassíts egy kicsit.',
  copy: 'Nézd meg jól a mintát, mielőtt rajzolsz.'
} as const;

/** "három csillag": the stars as words, for screen readers. */
export const starWords = (n: number) => `${['nulla', 'egy', 'két', 'három'][n]} csillag`;
