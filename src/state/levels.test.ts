import { save } from './testSave';
import { describe, expect, it } from 'vitest';
import { buildAddRound } from '../worlds/garden/games/add/logic';
import { LADDER_RULES, ladderOf } from './ladder';
import { buildFlashRound } from '../worlds/garden/games/flash/logic';
import { buildLearnRound } from '../worlds/garden/games/learn/logic';
import { buildLevelRound } from '../worlds/garden/games/patterns/logic';
import { plantForLevel } from '../worlds/garden/games/water/logic';
import { LADDER_GAMES, type LadderGame } from './games';
import { LEVEL_SETTINGS, ladderHint, ladderStepLine } from './levels';
import { DEFAULT_PROGRESS, readProgress } from './progress';

const setting = (id: string) => LEVEL_SETTINGS.find((s) => s.id === id)!;

describe('per-game level settings', () => {
  it('reads back every option it applies, for every game', () => {
    for (const s of LEVEL_SETTINGS) {
      for (const o of s.options) {
        expect(s.current(s.apply(DEFAULT_PROGRESS, o.value))).toBe(o.value);
      }
    }
  });

  it('starts at level one on a fresh profile', () => {
    for (const s of LEVEL_SETTINGS) expect(s.current(DEFAULT_PROGRESS)).toBe(s.options[0].value);
  });

  it('changes what the game actually serves', () => {
    expect(buildLearnRound(setting('learn').apply(DEFAULT_PROGRESS, 10).games.learn.round).count).toBe(11);
    expect(plantForLevel(ladderOf(setting('water').apply(DEFAULT_PROGRESS, 2), 'water').level, 0).target).toBeGreaterThan(10);
    expect(buildLevelRound(ladderOf(setting('patterns').apply(DEFAULT_PROGRESS, 1), 'patterns').level, 0).shape).toBe('ABC');
    expect(ladderOf(setting('trace').apply(DEFAULT_PROGRESS, 2), 'trace')).toMatchObject({ level: 2, floor: 2 });
    const flash = setting('flash').apply(DEFAULT_PROGRESS, 3);
    expect(buildFlashRound(0, ladderOf(flash, 'flash').level).count).toBeGreaterThanOrEqual(6);
    const add = setting('add').apply({ ...DEFAULT_PROGRESS, addStreak: 3 }, 12);
    expect(ladderOf(add, 'add')).toMatchObject({ level: 12, floor: 12, streak: 0 });
    expect(buildAddRound(0, ladderOf(add, 'add').level).answer).toBeGreaterThan(20);
  });

  it('moves an older Méhkas save onto the new ladder once, and leaves fresh profiles at the start', () => {
    // Saves from before versions, written with the first Méhkas ladder (no addLevelsVersion) or the second.
    expect(readProgress({ addLevel: 0, addSolved: 7 }).addLevel).toBe(2);
    expect(readProgress({ addLevel: 4, addSolved: 30 }).addLevel).toBe(8);
    expect(readProgress({ addLevelsVersion: 2, addLevel: 9, addSolved: 30 }).addLevel).toBe(12);
    expect(readProgress({ addLevel: 0, addSolved: 0 }).addLevel).toBe(0);
    expect(readProgress({ addLevelsVersion: 3, addLevel: 9, addSolved: 30 }).addLevel).toBe(9);
    const once = readProgress({ addLevel: 1, addSolved: 3 });
    expect(readProgress(once)).toEqual(once);
  });

  it('keeps other progress untouched', () => {
    const p = save({ seeds: 7, garden: ['tulipan'] });
    for (const s of LEVEL_SETTINGS) {
      const next = s.apply(p, s.options[s.options.length - 1].value);
      expect(next.worlds.garden.earned).toBe(7);
      expect(next.garden).toEqual(['tulipan']);
    }
  });

  it('says in its hint exactly how the ladder steps', () => {
    // The parents' corner read these before the hints came from LADDER_RULES; a changed rule changes its hint.
    const before: Record<LadderGame, string> = {
      water: '4 jó virág egymás után: nehezebb szint, 3 túlöntözött egymás után: könnyebb (kannával lehet túlönteni). Ez alá nem lép vissza.',
      patterns: '4 jó válasz egymás után (a vegyes szinteken 7): nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      trace: '5 szám egymás után: nehezebb szint, 3 nehéz szám egymás után: könnyebb. Ez alá nem lép vissza.',
      flash: '4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      add: '5 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      pots: '5 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      path: 'Robotműhely. 4 jó pálya egymás után: nehezebb szint, 2 nehéz pálya egymás után: könnyebb. Ez alá nem lép vissza.',
      sort: 'Robotműhely. 4 jó kör egymás után: nehezebb szint, 2 nehéz kör egymás után: könnyebb. Ez alá nem lép vissza.',
      scale: 'Robotműhely. 4 jó kör egymás után: nehezebb szint, 2 nehéz kör egymás után: könnyebb. Ez alá nem lép vissza.',
      seq: 'Robotműhely. 4 jó kör egymás után: nehezebb szint, 2 nehéz kör egymás után: könnyebb. Ez alá nem lép vissza.',
      mirror: 'Robotműhely. 4 jó kör egymás után: nehezebb szint, 2 nehéz kör egymás után: könnyebb. Ez alá nem lép vissza.',
      code: 'Robotműhely. 4 jó kör egymás után: nehezebb szint, 2 nehéz kör egymás után: könnyebb. Ez alá nem lép vissza.',
      fix: 'Robotműhely. 4 jó kör egymás után: nehezebb szint, 2 nehéz kör egymás után: könnyebb. Ez alá nem lép vissza.',
      day: 'Óratorony. 4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      season: 'Óratorony. 4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      set: 'Óratorony. 4 jól beállított óra egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      read: 'Óratorony. 4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      digi: 'Óratorony. 4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      sleep: 'Óratorony. 4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      sand: 'Óratorony. 4 jó válasz egymás után: nehezebb szint, 3 nehéz feladat egymás után: könnyebb. Ez alá nem lép vissza.',
      road: 'Festőműhely. 4 úton maradó út egymás után: nehezebb szint, 3 nehéz út egymás után: könnyebb (ha megmutattatta az utat, vagy a vonal több mint harmada kilógott). Ez alá nem lép vissza. Telefonon a 6. szinttől érintőtollal érdemes: ott a vonal vékonyabb az ujjbegynél, és az ujj eltakarja.',
      lines: 'Festőműhely. 4 szép vonal egymás után: nehezebb szint, 3 nehéz vonal egymás után: könnyebb (ha megmutattatta az utat, vagy a vonal több mint harmada kilógott). Ez alá nem lép vissza. Telefonon a 6. szinttől érintőtollal érdemes: ott a vonal vékonyabb az ujjbegynél, és az ujj eltakarja.',
      cut: 'Festőműhely. 4 pontos vágás egymás után: nehezebb szint, 3 nehéz vágás egymás után: könnyebb (ha megmutattatta az utat, vagy a vonal több mint harmada kilógott). Ez alá nem lép vissza.',
      dots: 'Festőműhely. 4 kész kép egymás után: nehezebb szint, 3 nehéz kép egymás után: könnyebb (ha megmutattatta az utat, vagy a vonal több mint harmada kilógott). Ez alá nem lép vissza. Telefonon a 6. szinttől érintőtollal érdemes: ott a vonal vékonyabb az ujjbegynél, és az ujj eltakarja.',
      copy: 'Festőműhely. 4 jó másolat egymás után: nehezebb szint, 3 nehéz forma egymás után: könnyebb (ha megmutattatta, hogyan kell rajzolni, vagy a rajz kevéssé hasonlított a mintára). Ez alá nem lép vissza.',
      maze: 'Festőműhely. 4 megtalált út egymás után: nehezebb szint, 3 nehéz útvesztő egymás után: könnyebb (ha megmutattatta az utat, vagy a vonal több mint harmada átment a falon; a zsákutcába tévedés nem számít). Ez alá nem lép vissza. Telefonon a 5. szinttől érintőtollal érdemes: ott a vonal vékonyabb az ujjbegynél, és az ujj eltakarja.',
      colour: 'Festőműhely. 4 szépen kiszínezett kép egymás után: nehezebb szint, 3 nehéz kép egymás után: könnyebb (ha megmutattatta, mi maradt, vagy a szín több mint harmada kiment a vonalon). Ez alá nem lép vissza.'
    };
    for (const game of LADDER_GAMES) expect(ladderHint(game)).toBe(before[game]);
  });

  it('names the step-up count the ladder really uses on the levels page', () => {
    expect(ladderStepLine('water')).toBe('4 jó virág után magától lép');
    expect(ladderStepLine('trace')).toBe('5 szám után magától lép');
    expect(ladderStepLine('path')).toBe('4 jó pálya után magától lép');
    expect(ladderStepLine('patterns')).toBe('4 jó válasz (a vegyes szinteken 7) után magától lép');
    for (const game of LADDER_GAMES) expect(ladderStepLine(game)).toMatch(new RegExp(`^${LADDER_RULES[game].up} `));
  });
});
