// The open-source components Kalandka ships and their licenses, for grown-ups: grouped, with a plain line on what
// each one does, and the full license text a tap away. The list itself is written at build time from what really
// went into the app (scripts/third-party-notices.mjs), so this page only lays it out.

import { useEffect, useState } from 'react';
import { SOURCE } from './LegalPage';

type Notice = { name: string; version: string; license: string; homepage: string | null; copyright: string | null; text: string };

/** What a parent sees for a package: a friendlier name where the package's is technical, and what it does here. */
const ABOUT: Record<string, { label?: string; use: string }> = {
  '@fontsource/baloo-2': { label: 'Baloo 2', use: 'A címek és a gombok betűi' },
  '@fontsource/nunito': { label: 'Nunito', use: 'Minden más szöveg betűi' },
  react: { label: 'React', use: 'A felület felépítése' },
  'react-dom': { use: 'A felület megjelenítése a böngészőben' },
  scheduler: { use: 'A React belső ütemezője' },
  jsqr: { label: 'jsQR', use: 'QR-kód beolvasása a profilok áthozásához' },
  'qrcode-generator': { use: 'QR-kód készítése a profilok átviteléhez' },
  'workbox-core': { use: 'Az internet nélküli működés alapja' },
  'workbox-precaching': { use: 'Az alkalmazás fájljainak előre letöltése' },
  'workbox-routing': { use: 'A fájlok kiszolgálása a készülékről' },
  'workbox-strategies': { use: 'Mikor a készülékről, mikor a netről' },
  'workbox-window': { use: 'Az új verziók észlelése' }
};

/** The page's sections, in order; every package lands in the one `groupOf` names. */
const GROUPS = [
  { id: 'fonts', title: 'Betűtípusok', blurb: 'A magyar ő és ű betűket külön, kis fájlokba vágtuk ki belőlük, hogy gyorsan betöltődjenek.' },
  { id: 'code', title: 'Programkönyvtárak', blurb: 'Az alkalmazás működését adó kód.' },
  { id: 'offline', title: 'Internet nélküli működés', blurb: 'Ezek tárolják el az alkalmazást a készüléken, hogy internet nélkül is elinduljon.' }
] as const;

const groupOf = (n: Notice) => (n.name.startsWith('@fontsource/') ? 'fonts' : n.name.startsWith('workbox-') ? 'offline' : 'code');

const LICENSE_TONE: Record<string, string> = { MIT: 'mit', 'OFL-1.1': 'ofl', 'Apache-2.0': 'apache' };

const DATA_URL = '/third-party-notices.json';

export function LicensesPage({ onBack }: { onBack?: () => void }) {
  const [notices, setNotices] = useState<Notice[] | 'failed' | undefined>();

  useEffect(() => {
    let live = true;
    fetch(DATA_URL)
      .then((r) => (r.ok ? (r.json() as Promise<Notice[]>) : Promise.reject(new Error(String(r.status)))))
      .then((list) => live && setNotices(list))
      .catch(() => live && setNotices('failed'));
    return () => {
      live = false;
    };
  }, []);

  const list = Array.isArray(notices) ? notices : [];
  const grouped = GROUPS.map((g) => ({ ...g, items: list.filter((n) => groupOf(n) === g.id) }));

  const counts = new Map<string, number>();
  for (const n of list) counts.set(n.license, (counts.get(n.license) ?? 0) + 1);

  return (
    <div className="pa-page lic">
      {onBack && (
        <button type="button" className="pa-foot__link lic__back" onClick={onBack}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Jogi információk
        </button>
      )}
      <header className="pa-head">
        <div>
          <h1 className="pa-h1">Nyílt forráskódú licencek</h1>
          <p className="pa-lead">
            A Kalandka saját kódja szabad szoftver (AGPL-3.0). Ezekre a nyílt forráskódú összetevőkre épül; mindegyik a saját licence szerint
            használható. A teljes licencszöveg az összetevőre koppintva nyílik le.
          </p>
        </div>
      </header>

      {notices === undefined && <p className="pa-muted">Betöltés…</p>}
      {notices === 'failed' && (
        <p className="pa-legal">
          A lista most nem tölthető be. Szövegként itt is elérhető:{' '}
          <a href={SOURCE.notices} target="_blank" rel="noreferrer">
            third-party-notices.txt
          </a>
        </p>
      )}

      {list.length > 0 && (
        <>
          <ul className="lic__counts" aria-label="Összesítés">
            <li>
              <b>{list.length}</b> összetevő
            </li>
            {[...counts].map(([license, n]) => (
              <li key={license}>
                <b>{n}</b> {license}
              </li>
            ))}
          </ul>

          {grouped
            .filter((g) => g.items.length > 0)
            .map((g) => (
              <section key={g.id} className="pa-card lic__group" aria-label={g.title}>
                <div className="lic__group-head">
                  <h2 className="pa-h2">{g.title}</h2>
                  <p className="pa-muted">{g.blurb}</p>
                </div>
                <ul className="lic__items">
                  {g.items.map((n) => (
                    <li key={n.name}>
                      <details className="lic__item">
                        <summary>
                          <svg className="lic__chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 5l7 7-7 7" />
                          </svg>
                          <span className="lic__name">
                            <span>
                              <b>{ABOUT[n.name]?.label ?? n.name}</b> <small>{n.version}</small>
                            </span>
                            {ABOUT[n.name] && <small>{ABOUT[n.name].use}</small>}
                          </span>
                          <span className={`lic__chip lic__chip--${LICENSE_TONE[n.license] ?? 'other'}`}>{n.license}</span>
                        </summary>
                        <div className="lic__body">
                          {n.copyright && <p className="lic__copyright">{n.copyright}</p>}
                          {n.homepage && (
                            <a href={n.homepage} target="_blank" rel="noreferrer">
                              {n.homepage.replace(/^https?:\/\//, '')}
                            </a>
                          )}
                          <pre className="lic__text" tabIndex={0} aria-label={`${n.name} licencszövege`}>
                            {n.text}
                          </pre>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

          <p className="pa-muted">
            A lista minden kiadásnál magától frissül abból, ami ténylegesen bekerül az alkalmazásba. Szövegként is letölthető:{' '}
            <a href={SOURCE.notices} target="_blank" rel="noreferrer" className="lic__link">
              third-party-notices.txt
            </a>
          </p>
        </>
      )}
    </div>
  );
}
