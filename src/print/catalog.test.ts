import { save } from '../state/testSave';
import { describe, expect, it } from 'vitest';
import { GAME_IDS, type LadderGame } from '../state/games';
import { LADDER_LEVELS, ladderOf, startAt, withLadder } from '../state/ladder';
import { DEFAULT_PROGRESS } from '../state/progress';
import { PATTERN_LEVELS } from '../worlds/garden/games/patterns/logic';
import { SHEET_LADDER, markPageDone, pagesDoneIn } from '../state/stickers';
import { POTS_LEVELS } from '../worlds/garden/games/pots/logic';
import { PRINT_SHEETS, buildPages, nextPrintout, openLink, pageRef, sheetFor, tasksPerPage, type PrintChoice } from './catalog';
import { linkHash, pageKey, readLink, readScanned } from './link';
import REVISIONS from './revisions.json';
import { DENSITIES, MAX_PAGES } from './sheet';

describe('printable sheets', () => {
  it('has a sheet for every game', () => {
    expect(PRINT_SHEETS.map((s) => s.id).sort()).toEqual([...GAME_IDS, 'mixgarden', 'mixrobot', 'mixtower', 'mixstudio'].sort());
  });

  it('fills every page of every level and size', () => {
    for (const s of PRINT_SHEETS) {
      for (let level = 0; level < s.levels.length; level++) {
        for (const { id: density } of DENSITIES) {
          const pages = buildPages(s, { level, density, pages: 2, batch: 3 });
          const count = tasksPerPage(s, level, density);
          expect(pages, `${s.id} ${level} ${density}`).toHaveLength(2);
          for (const p of pages) expect(p.tasks, `${s.id} ${level} ${density}`).toHaveLength(count);
        }
      }
    }
  });

  it('puts more tasks on a page the smaller they are', () => {
    for (const s of PRINT_SHEETS) {
      for (let level = 0; level < s.levels.length; level++) {
        const [big, normal, many] = DENSITIES.map((d) => tasksPerPage(s, level, d.id));
        expect(big, s.id).toBeLessThan(normal);
        expect(normal, s.id).toBeLessThan(many);
        expect(big, s.id).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('prints the same tasks for the same choice, and new ones for the next batch only where "Új feladatok" is offered', () => {
    for (const s of PRINT_SHEETS) {
      for (let level = 0; level < s.levels.length; level++) {
        const at = (batch: number) => buildPages(s, { level, density: 'normal', pages: 1, batch });
        expect(at(1)).toEqual(at(1));
        if (s.reshuffles?.(level) ?? true) expect(at(2), `${s.id} ${level}`).not.toEqual(at(1));
        else expect(at(2), `${s.id} ${level}`).toEqual(at(1));
      }
    }
  });

  it('copes with any printout number the page may pick', () => {
    for (const s of PRINT_SHEETS) {
      for (let level = 0; level < s.levels.length; level++) {
        expect(() => buildPages(s, { level, density: 'many', pages: 5, batch: 9_999 }), `${s.id} ${level}`).not.toThrow();
      }
    }
  });

  it('moves on to new tasks once every page of the printout is marked done, so the next one counts again', () => {
    const s = sheetFor('water');
    const choice: PrintChoice = { level: 0, density: 'normal', pages: 2, batch: 7 };
    const key = (c: PrintChoice, page: number) => pageKey(pageRef(s, c, page));
    expect(nextPrintout(s, choice, [])).toBe(choice);
    // A page still to do keeps the printout, so its answers stay at hand.
    expect(nextPrintout(s, choice, [key(choice, 0)])).toBe(choice);
    const next = nextPrintout(s, choice, [key(choice, 0), key(choice, 1)]);
    expect(next).toEqual({ ...choice, batch: 8 });
    expect(buildPages(s, next)).not.toEqual(buildPages(s, choice));
    const progress = [0, 1].reduce((p, page) => markPageDone(p, key(choice, page), [true]), DEFAULT_PROGRESS);
    expect(markPageDone(progress, key(next, 0), [true])).not.toBe(progress);
  });

  it('starts a new child on the first level', () => {
    for (const s of PRINT_SHEETS) expect(s.current(DEFAULT_PROGRESS), s.id).toBe(0);
  });

  it('prints Virágsor\'s top levels with their own sheets, two answers where two flowers are missing', () => {
    const s = sheetFor('patterns');
    const at = (level: number) => s.current(withLadder(DEFAULT_PROGRESS, 'patterns', startAt(ladderOf(DEFAULT_PROGRESS, 'patterns'), level)));
    // One sheet a level, with AAB and ABB apart: the third level opens on AAB.
    expect(PATTERN_LEVELS.map((_, level) => at(level))).toEqual([0, 1, 2, 4, 5, 6, 7, 8, 9, 10]);
    type Task = { shown: (string | null)[]; answers: string[]; slots: number };
    const tasks = (level: number) => buildPages(s, { level, density: 'many', pages: 1, batch: 2 })[0].tasks as Task[];
    for (const level of [8, 9, 10]) {
      for (const t of tasks(level)) {
        expect(t.slots).toBe(8);
        expect(t.shown.length).toBeLessThanOrEqual(8);
        expect(t.answers).toHaveLength(level === 10 ? 2 : 1);
        expect(t.shown.filter((k) => k === null)).toHaveLength(t.answers.length);
      }
    }
    expect(tasks(8).every((t) => t.shown[t.shown.length - 1] === null)).toBe(true);
    expect(tasks(10).every((t) => t.answers[0] !== t.answers[1])).toBe(true);
    // AABB asks what comes next in a row of six.
    for (const t of tasks(5)) expect([t.slots, t.shown.length, t.shown.at(-1)]).toEqual([6, 6, null]);
  });

  it('prints Virágsor\'s growing bunches with the game\'s own steps and answer among the choices', () => {
    const s = sheetFor('patterns');
    type Grow = { grow: { counts: number[]; answer: number; choices: number[] } };
    for (const [level, step] of [[6, 1], [7, 2]]) {
      for (const { grow } of buildPages(s, { level, density: 'many', pages: 1, batch: 2 })[0].tasks as Grow[]) {
        expect(grow.counts.slice(1).map((n, i) => n - grow.counts[i])).toEqual(grow.counts.slice(1).map(() => step));
        expect(grow.answer).toBe(grow.counts.at(-1)! + step);
        expect(grow.choices).toContain(grow.answer);
      }
    }
  });

  it('has a sheet for every level of every game, and opens the one of the child\'s level', () => {
    // Paper cannot hide a box: Cserépbarátok's Letakarva prints the ten friends in sight.
    const unprintable: Partial<Record<string, number[]>> = { pots: [POTS_LEVELS.length - 1] };
    for (const game of Object.keys(LADDER_LEVELS) as LadderGame[]) {
      const s = sheetFor(game);
      const levelsOf = (sheet: number) => SHEET_LADDER[game]?.[sheet] ?? [sheet];
      LADDER_LEVELS[game].forEach((_, level) => {
        const sheet = s.current(withLadder(DEFAULT_PROGRESS, game, startAt(ladderOf(DEFAULT_PROGRESS, game), level)));
        expect(sheet, `${game} ${level}`).toBeLessThan(s.levels.length);
        if (unprintable[game]?.includes(level)) expect(levelsOf(sheet), `${game} ${level}`).not.toContain(level);
        else expect(levelsOf(sheet), `${game} ${level}`).toContain(level);
      });
      // And no sheet stands for a level the game does not have.
      s.levels.forEach((_, sheet) => expect(levelsOf(sheet).every((l) => l < LADDER_LEVELS[game].length), `${game} sheet ${sheet}`).toBe(true));
    }
    // Számmagok has no ladder: its sheets follow the round, Vegyesen after twenty.
    const learn = sheetFor('learn');
    expect([0, 5, 10, 15, 19, 20, 24].map((learnRound) => learn.current(save({ learnRound })))).toEqual([0, 1, 2, 3, 3, 4, 4]);
  });
});

describe('answer links', () => {
  it('leads every page of every game, level and size back to its own tasks', () => {
    for (const s of PRINT_SHEETS) {
      for (let level = 0; level < s.levels.length; level++) {
        for (const { id: density } of DENSITIES) {
          const choice = { level, density, pages: MAX_PAGES, batch: 9_999 };
          buildPages(s, choice).forEach((p, page) => {
            const opened = openLink(readLink(linkHash(pageRef(s, choice, page)))!);
            expect(opened.kind === 'page' && opened.tasks, `${s.id} ${level} ${density} ${page}`).toEqual(p.tasks);
          });
        }
      }
    }
    // Each link rebuilds its printout up to its page, so this walks every sheet many times over: ~3 s alone, more
    // when the whole suite shares the CPU.
  }, 30_000);

  it('fits a version 4 code on the real address, so the printed square stays about 20 mm', () => {
    const longest = PRINT_SHEETS.map((s) => `https://www.kalandka.hu/${linkHash(pageRef(s, { level: 9, density: 'normal', pages: 5, batch: 999_999 }, 4))}`);
    for (const url of longest) expect(url.length, url).toBeLessThanOrEqual(62);
  });

  it('counts a finished page of every game in that game’s world', () => {
    for (const s of PRINT_SHEETS) {
      const key = pageKey(pageRef(s, { level: 0, density: 'normal', pages: 1, batch: 1 }, 0));
      expect(pagesDoneIn(markPageDone(DEFAULT_PROGRESS, key, [true]), s.world), s.id).toBe(1);
    }
  });

  it('opens a scanned sheet with the very tasks printed on it, from any copy of the app', () => {
    for (const s of PRINT_SHEETS) {
      const choice = { level: s.levels.length - 1, density: 'normal' as const, pages: 3, batch: 4242 };
      const opened = openLink(readScanned(`https://www.kalandka.hu/${linkHash(pageRef(s, choice, 2))}`)!);
      expect(opened.kind === 'page' && opened.tasks, s.id).toEqual(buildPages(s, choice)[2].tasks);
    }
    expect(readScanned('https://example.com/')).toBeNull();
    expect(readScanned('WIFI:S:otthon;;')).toBeNull();
  });

  it('sees through links it did not print', () => {
    expect(readLink('')).toBeNull();
    expect(readLink('#valami')).toBeNull();
    for (const hash of ['#lap1=', '#lap1=code', '#lap1=code.1.2.x.1.0', '#lap1=code.1.2.n.-1.0', '#lap1=code.1.2.n.007.0', '#lap01=code.1.2.n.7.0']) {
      expect(readLink(hash), hash).toEqual({ kind: 'bad' });
    }
    expect(openLink(readLink('#lap1=nincs.1.0.n.1.0')!)).toEqual({ kind: 'bad' });
    expect(openLink(readLink('#lap1=code.1.99.n.1.0')!)).toEqual({ kind: 'bad' });
    expect(openLink(readLink(`#lap1=code.1.0.n.1.${MAX_PAGES}`)!)).toEqual({ kind: 'bad' });
  });

  it('never shows the answers of another revision', () => {
    const s = sheetFor('code');
    const hash = (rev: number) => linkHash({ id: s.id, rev, level: 0, density: 'normal', batch: 1, page: 0 });
    expect(openLink(readLink(hash(s.rev))!).kind).toBe('page');
    expect(openLink(readLink(hash(s.rev - 1))!).kind).toBe('older');
    expect(openLink(readLink(hash(s.rev + 1))!).kind).toBe('newer');
    expect(openLink(readLink('#lap2=code.1.0.n.1.0')!).kind).toBe('newer');
  });

  /**
   * A short fingerprint of everything the game puts on paper. Numbers count to 10 digits: Math.sin and Math.cos may
   * differ in the last digit between Node versions, which changes no drawing but would change the fingerprint.
   */
  function fingerprint(s: (typeof PRINT_SHEETS)[number]): string {
    const pages = s.levels.flatMap((_, level) => DENSITIES.flatMap(({ id: density }) => [0, 1, 9_999].map((batch) => buildPages(s, { level, density, pages: 2, batch }))));
    const json = JSON.stringify(pages, (_key, v: unknown) => (typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(10)) : v));
    let h = 0x811c9dc5;
    for (const c of json) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    return (h >>> 0).toString(16);
  }

  it('makes every change to the tasks raise the game\'s revision', () => {
    const known: Record<string, string> = REVISIONS;
    for (const s of PRINT_SHEETS) {
      const key = `${s.id}@${s.rev}`;
      // New tasks: raise `rev` in the game's PrintSpec and add this line to revisions.json, keeping the old lines.
      expect(`${key} ${known[key]}`, `${s.id}: its tasks changed, so old printed pages would show wrong answers`).toBe(`${key} ${fingerprint(s)}`);
    }
  }, 30_000);
});
