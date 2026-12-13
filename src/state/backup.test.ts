import { save } from './testSave';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PROGRESS } from './progress';
import { addKid, applyUpdate, fromProgress, progressOf } from './profiles';
import { backupFileName, backupText, readBackup } from './backup';
import { merge } from './transfer';

const family = () => {
  let s = addKid(fromProgress(DEFAULT_PROGRESS, 'a'), { name: 'Lili', avatar: 'ladybug', age: '5' }, 'b');
  s = applyUpdate(s, 'a', (p) => save({ seeds: 42, addLevel: 7, garden: ['tulipan'], voice: false }, p));
  return applyUpdate(s, 'b', (p) => save({ bolts: 12, seqSolved: 9 }, p));
};

describe('backup file', () => {
  it('brings back every child, their progress and the device settings', () => {
    const s = family();
    const back = readBackup(backupText(s))!;
    expect(back.kids).toEqual(s.kids);
    expect(back.activeId).toBe(s.activeId);
    expect(progressOf(back, 'a')).toEqual(progressOf(s, 'a'));
    expect(progressOf(back, 'b')).toEqual(progressOf(s, 'b'));
    expect(progressOf(back, 'a').voice).toBe(false);
  });

  it('restores onto a freshly installed app, replacing its blank profile', () => {
    const s = family();
    const plan = merge(fromProgress(DEFAULT_PROGRESS, 'fresh'), readBackup(backupText(s))!);
    expect(plan.tooMany).toBe(false);
    expect(plan.result.kids.map((k) => k.id)).toEqual(['a', 'b']);
    expect(progressOf(plan.result, 'a').worlds).toEqual(progressOf(s, 'a').worlds);
  });

  it('refuses files that are not a Kalandka backup, or hold no children', () => {
    expect(readBackup('')).toBeNull();
    expect(readBackup('not json')).toBeNull();
    expect(readBackup('null')).toBeNull();
    expect(readBackup(JSON.stringify(family()))).toBeNull();
    expect(readBackup(JSON.stringify({ kalandka: 1, profiles: { kids: [] } }))).toBeNull();
    expect(readBackup(JSON.stringify({ kalandka: 1, profiles: { kids: [{ id: 'x' }] } }))).toBeNull();
  });

  it('refuses a file from a newer format it cannot read', () => {
    const file = JSON.parse(backupText(family()));
    expect(readBackup(JSON.stringify({ ...file, kalandka: 2 }))).toBeNull();
  });

  it('names the file by the local date', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 30))).toBe('kalandka-mentes-2026-01-05.json');
  });
});
