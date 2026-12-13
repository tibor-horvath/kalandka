import type { WorldManifest } from '../types';

/** Festőműhely, Pötty's world: the hand's skills, steady lines and careful fingers before writing. */
export const studio = {
  id: 'studio',
  name: 'Festőműhely',
  guide: 'Pötty',
  about: 'Ügyes kéz, vonalak, írás előtt',
  // Pötty speaks in Csepi's voice, like Kakukk: the voice settings have one voice for the robot and one for the others.
  speaker: 'csepi',
  color: '#D9485F',
  reward: { unit: 'festék', yours: 'festéked', object: 'festéket', theirs: 'festékei', tasksPer: 2, task: 'feladat' },
  games: [
    { id: 'road', name: 'Kanyargós út' },
    { id: 'lines', name: 'Vonalvarázs' },
    { id: 'cut', name: 'Ollócska' },
    { id: 'dots', name: 'Pontról pontra' },
    { id: 'copy', name: 'Formamásoló' },
    { id: 'maze', name: 'Útvesztő' },
    { id: 'colour', name: 'Kifestő' }
  ]
} as const satisfies WorldManifest;
