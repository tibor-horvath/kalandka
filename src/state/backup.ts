import { parseProfiles, type Profiles } from './profiles';

// A backup a parent keeps as a file (in Files, Drive, an e-mail to themselves) and loads back later on
// this device or any other: the way to keep progress across reinstalling the app, which on an iPhone
// deletes everything the app saved. Plain JSON, so a newer app can still read an old file.

/** Format 1 of a Kalandka backup file. */
const FORMAT = 1;

interface BackupFile {
  kalandka: number;
  savedAt: string;
  profiles: Profiles;
}

/** The backup file's contents. */
export function backupText(s: Profiles, now = new Date()): string {
  const file: BackupFile = { kalandka: FORMAT, savedAt: now.toISOString(), profiles: s };
  return JSON.stringify(file);
}

/** "kalandka-mentes-2026-12-13.json", by the device's own date. */
export function backupFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `kalandka-mentes-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/** The save in a backup file, or null when the text is not a Kalandka backup holding any profiles. */
export function readBackup(text: string): Profiles | null {
  try {
    const file = JSON.parse(text) as Partial<BackupFile> | null;
    if (!file || typeof file.kalandka !== 'number' || file.kalandka > FORMAT) return null;
    const kids = file.profiles?.kids;
    // parseProfiles would turn an empty save into a fresh profile; that must not replace real ones.
    if (!Array.isArray(kids) || !kids.length) return null;
    const s = parseProfiles(JSON.stringify(file.profiles), null);
    // Kids it could not read are dropped; a file with none left is not a backup.
    return s.kids.some((k) => kids.some((f: { id?: unknown }) => f?.id === k.id)) ? s : null;
  } catch {
    return null;
  }
}
