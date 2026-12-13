import { useRef, useState } from 'react';
import { useProfiles, type Profiles } from '../../state/profiles';
import { backupFileName, backupText, readBackup } from '../../state/backup';
import { ImportReview } from './TransferCard';

type Status = { kind: 'idle' } | { kind: 'saved' } | { kind: 'unreadable' } | { kind: 'restored'; added: number; updated: number };

/** Hands the file to the share sheet on a phone or tablet (Files, Drive, e-mail), and downloads it elsewhere. */
async function keepFile(file: File): Promise<boolean> {
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Kalandka mentés' });
      return true;
    } catch (e) {
      // The parent closed the share sheet: nothing was kept, and that is their choice.
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/** Saves every profile to a file and loads it back: how progress survives reinstalling the app. */
export function BackupCard() {
  const { profiles } = useProfiles();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [incoming, setIncoming] = useState<Profiles | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const save = async () => {
    const now = new Date();
    const file = new File([backupText(profiles, now)], backupFileName(now), { type: 'application/json' });
    if (await keepFile(file)) setStatus({ kind: 'saved' });
  };

  const load = async (file: File | undefined) => {
    if (!file) return;
    const s = readBackup(await file.text().catch(() => ''));
    if (s) {
      setStatus({ kind: 'idle' });
      setIncoming(s);
    } else setStatus({ kind: 'unreadable' });
  };

  return (
    <section className="pa-card" aria-labelledby="s-backup">
      <h2 id="s-backup" className="pa-h2">
        Mentés fájlba
      </h2>
      {incoming ? (
        <ImportReview
          incoming={incoming}
          again="töltsd vissza újra a fájlt"
          onCancel={() => setIncoming(null)}
          onDone={(counts) => {
            setIncoming(null);
            setStatus({ kind: 'restored', ...counts });
          }}
        />
      ) : (
        <>
          {status.kind === 'restored' && (
            <div className="pa-note pa-note--good" role="status">
              <p>
                <b>Visszatöltve!</b>{' '}
                {[status.added && `${status.added} új gyerkőc`, status.updated && `${status.updated} frissített profil`].filter(Boolean).join(', ')} a
                kerttel, a matricákkal és a szintekkel együtt ezen az eszközön van.
              </p>
            </div>
          )}
          {status.kind === 'saved' && (
            <p className="pa-muted" role="status">
              <b>Elmentve.</b> Tartsd meg a fájlt egy biztos helyen, például a Fájlok alkalmazásban vagy egy e-mailben magadnak.
            </p>
          )}
          {status.kind === 'unreadable' && (
            <p className="pa-muted" role="alert">
              Ez a fájl nem Kalandka mentés, vagy megsérült. Válaszd ki a <b>kalandka-mentes-….json</b> fájlt.
            </p>
          )}
          <p className="pa-muted">
            A gyerkőcök profilja, kertje, matricái, szintjei és a beállítások elmenthetők egy fájlba, és később visszatölthetők ide vagy egy
            másik eszközre. <b>iPhone-on és iPaden az alkalmazás törlése a haladást is törli</b>, ezért újratelepítés előtt készíts mentést.
          </p>
          <p className="pa-muted">
            A fájl tartalmazza a gyerkőcök becenevét és haladását, ezért tartsd a saját tárhelyeden, és ne oszd meg másokkal.
          </p>
          <div className="pa-row">
            <button type="button" className="pa-btn" onClick={save}>
              Mentés fájlba
            </button>
            <button type="button" className="pa-btn pa-btn--quiet" onClick={() => picker.current?.click()}>
              Visszatöltés fájlból
            </button>
            {/* No accept filter: iOS greys out .json files it has no type for. */}
            <input
              ref={picker}
              type="file"
              hidden
              onChange={(e) => {
                void load(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </>
      )}
    </section>
  );
}
