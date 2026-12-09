import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Csepi } from '../../components/Csepi';
import { MixArt } from '../../components/island';
import { Csavar, Rover } from '../../worlds/robot/art';
import { MAX_PAGES, PRINT_SHEETS, buildPages, nextPrintout, pageRef, saveChoice, savedChoice, sheetFor, tasksPerPage, type PrintChoice } from '../../print/catalog';
import { EXTRAS, extraFor, type ExtraId } from '../../print/extras';
import { linkUrl, pageKey } from '../../print/link';
import { DENSITIES, ExplainSheet, OtherAnswers, Sheet, type PrintId, type PrintSpec } from '../../print/sheet';
import { kidName, useProfiles, type AgeBand } from '../../state/profiles';
import { useProgress, type Progress } from '../../state/progress';
import { PAGE_STEPS, pagesDoneIn } from '../../state/stickers';
import { PageCheck } from './PageCheck';
import { WORLDS, currentWorld, type WorldId } from '../../state/worlds';
import { GAME_IDS, type GameId } from '../../state/games';
import { GAME_DEFS } from '../../worlds/defs';
import { WORLD_MARKS } from '../../worlds/marks';
import { ScanSheet } from './ScanSheet';
import { Check } from './controls';

/** Width of an A4 sheet in CSS pixels (210 mm); the preview scales it to its column. */
const SHEET_PX = 793.7;
const SHEET_RATIO = 297 / 210;

/** A game's task drawn small for its card, where its world has one (the Festőműhely's lines and roads). */
const SHEET_TASKS: Partial<Record<PrintId, ReactNode>> = Object.assign({}, ...Object.values(WORLD_MARKS).map((m) => m.sheetTasks ?? {}));

/** Each sheet's tile on the shelf: a game's from its definition, a mixed round's with its guide. */
const TILES: Record<PrintId, { glyph: ReactNode; tile: string }> = {
  mixgarden: { glyph: <MixArt guide="csepi" size={44} />, tile: 'pa-tile--sun' },
  mixrobot: { glyph: <MixArt guide="csavar" size={44} />, tile: 'pa-tile--sun' },
  mixtower: { glyph: <MixArt guide="kakukk" size={44} />, tile: 'pa-tile--sun' },
  mixstudio: { glyph: <MixArt guide="potty" size={44} />, tile: 'pa-tile--sun' },
  ...(Object.fromEntries(GAME_IDS.map((id) => [id, { glyph: GAME_DEFS[id].look.sheetGlyph ?? GAME_DEFS[id].look.glyph, tile: GAME_DEFS[id].look.tile }])) as Record<GameId, { glyph: string; tile: string }>)
};

const EXTRA_TILES: Record<ExtraId, { glyph: ReactNode; tile: string }> = {
  figures: { glyph: <Csepi />, tile: 'pa-tile--blue' },
  badges: { glyph: <Csavar mood="cheer" />, tile: 'pa-tile--sun' },
  robot: {
    glyph: (
      <svg className="px-tile-rover" viewBox="0 0 100 100">
        <Rover />
      </svg>
    ),
    tile: 'pa-tile--sky'
  }
};

/** "az 5 éves", "a 6 éves", "a 7 éves": the age a visitor picked on the landing page, with its article. */
function theAge(age: AgeBand): string {
  return age === '5' ? 'az 5 éves' : `a ${age === '7+' ? '7' : age} éves`;
}

/**
 * The printout a game's sheet opens with, and what its card's quick print prints: the one kept for this child,
 * or a first one at the child's level. A printout marked done gives way to new tasks, kept so the answers match the sheet printed next.
 */
function startChoice(s: PrintSpec<unknown>, kidId: string, progress: Progress, young: boolean): PrintChoice {
  const saved = savedChoice(kidId, s.id);
  if (!saved) return { level: s.current(progress), density: young ? 'big' : 'normal', pages: 1, batch: Math.floor(Math.random() * 10_000) };
  const next = nextPrintout(s, saved, progress.pagesDone);
  if (next !== saved) saveChoice(kidId, s.id, next);
  return next;
}

function pagesOf(s: PrintSpec<unknown>, c: PrintChoice, answers: boolean): ReactNode[] {
  const sheets = buildPages(s, c).map((p, i) => (
    <Sheet key={i} spec={s} level={c.level} grid={p.grid} tasks={p.tasks} answers={answers} footer={c.pages > 1 ? `${i + 1}/${c.pages}. lap` : ''} link={linkUrl(pageRef(s, c, i))} />
  ));
  // The magyarázó lap goes in front, outside the sheets' numbering: it has no tasks, answers or QR code.
  const explainer = c.explain ? s.explain?.(c.level) : null;
  return explainer ? [<ExplainSheet key="explain" spec={s} level={c.level} explainer={explainer} />, ...sheets] : sheets;
}

/** The sheets at the width of their column. */
function Preview({ children }: { children: ReactNode[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / SHEET_PX);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="ps-preview">
      {children.map((page, i) => (
        <div key={i} className="ps-preview__page" style={{ height: SHEET_PX * SHEET_RATIO * scale }}>
          <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}>{page}</div>
        </div>
      ))}
    </div>
  );
}

function Stepper({ label, value, dots, onStep, atMin, atMax }: { label: string; value: string; dots?: [number, number]; onStep: (by: number) => void; atMin: boolean; atMax: boolean }) {
  return (
    <div className="pa-stepper">
      <button type="button" className="pa-stepper__btn" disabled={atMin} onClick={() => onStep(-1)} aria-label={`${label}: kevesebb`}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
      <div className="pa-stepper__value" aria-live="polite">
        <span>{value}</span>
        {dots && (
          <span className="pa-dots" aria-hidden="true">
            {Array.from({ length: dots[1] }, (_, k) => (
              <i key={k} className={k <= dots[0] ? (k === dots[0] ? 'is-now' : 'is-done') : ''} />
            ))}
          </span>
        )}
      </div>
      <button type="button" className="pa-stepper__btn pa-stepper__btn--up" disabled={atMax} onClick={() => onStep(1)} aria-label={`${label}: több`}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
      </button>
    </div>
  );
}

/**
 * The grown-up checks the pages the child finished: the pages of the printout chosen here. A page picked opens its
 * answers to mark right or wrong (see PageCheck). Each counts once, towards the Feladatlapok stickers, and its
 * level's own sticker once enough answers in a row were right, as in the game.
 */
function DonePages({ s, choice, name }: { s: PrintSpec<unknown>; choice: PrintChoice; name: string }) {
  const { progress } = useProgress();
  const [open, setOpen] = useState<number | null>(null);
  const world = WORLDS.find((w) => w.id === s.world)!;
  // A new printout (level, size, batch) closes the page being checked: its tasks would no longer be on the paper.
  const printout = `${choice.level}.${choice.density}.${choice.batch}.${choice.pages}`;
  const [seen, setSeen] = useState(printout);
  if (seen !== printout) {
    setSeen(printout);
    setOpen(null);
  }
  const ref = open === null ? null : pageRef(s, choice, open);
  return (
    <section className="pa-card ps-done">
      <h2 className="pa-h2">Kész lapok</h2>
      <p className="pa-muted">
        Ha a gyerkőc befejezett egy lapot, válaszd ki, és jelöld a válaszait jónak vagy hibásnak. A feladatai úgy töltik a jutalomtartót, mint a játékban (
        {WORLDS.map((w) => `${w.name}: ${w.reward.tasksPer} feladat 1 ${w.reward.unit}`).join(', ')}), minden világban matrica jár a kész lapokért ({PAGE_STEPS.slice(0, 5).join(', ')}…
        lapnál), a lap szintjéért pedig akkor jár a játék saját matricája, ha egymás után elég válasz lett jó, mint a játékban.
      </p>
      <div className="pa-row">
        {Array.from({ length: choice.pages }, (_, i) => {
          const key = pageKey(pageRef(s, choice, i));
          const done = progress.pagesDone.includes(key);
          const label = choice.pages > 1 ? `${i + 1}. lap` : 'A lap';
          return (
            <button key={key} type="button" className={`pa-btn${done ? ' pa-btn--go' : ''}${open === i ? ' is-open' : ''}`} aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              {done && (
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
              {label} {done ? 'kész' : 'ellenőrzése'}
            </button>
          );
        })}
      </div>
      {ref && (
        <div className="pc-panel">
          <PageCheck
            key={pageKey(ref)}
            spec={s}
            pageKey={pageKey(ref)}
            level={choice.level}
            tasks={buildPages(s, { ...choice, pages: ref.page + 1 })[ref.page].tasks}
            world={s.world}
            worldName={world.name}
            name={name}
          />
        </div>
      )}
      <p className="pa-muted" aria-live="polite">
        Ebben a világban eddig <b>{pagesDoneIn(progress, s.world)}</b> kész lap.
      </p>
    </section>
  );
}

/**
 * While true, the sheets go into a layer of their own beside the app, which print.css shows on paper and hides everything else.
 * `name` is the document's title meanwhile: also the file name when the sheet is saved as a PDF.
 */
function usePrinting(name: string): [boolean, (on: boolean) => void] {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const title = document.title;
    document.title = `Kalandka – ${name}`;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
      document.title = title;
    };
  }, [printing, name]);
  return [printing, setPrinting];
}

function PrintIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9V3h12v6" />
      <rect x="3" y="9" width="18" height="8" rx="2" />
      <path d="M7 14h10v7H7z" />
    </svg>
  );
}

function BackLink({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" className="pa-link ps-back" onClick={onBack}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {label}
    </button>
  );
}

/** A Kellékek page: the same for every child, so nothing to choose; a preview and the print button. */
function ExtraSheet({ id, onBack }: { id: ExtraId; onBack: () => void }) {
  const e = extraFor(id);
  const [printing, setPrinting] = usePrinting(e.title);
  return (
    <div className="pa-page">
      <BackLink label="Minden lap" onBack={onBack} />
      <header className="pa-head">
        <div>
          <h1 className="pa-h1">{e.title}</h1>
          <p className="pa-lead">{e.lead}</p>
        </div>
      </header>
      <div className="ps-layout">
        <div className="ps-controls">
          <div className="pa-row">
            <button type="button" className="pa-btn pa-btn--go" onClick={() => setPrinting(true)}>
              <PrintIcon />
              Nyomtatás
            </button>
          </div>
          <p className="pa-muted">Vastagabb papírra nyomtatva tovább bírja. A kivágás a felnőtt dolga, a gyerkőc a ragasztásban segíthet.</p>
        </div>
        <div className="ps-side">
          <Preview>{[<e.Page key="page" />]}</Preview>
        </div>
      </div>
      {printing && createPortal(<div className="ps-print"><e.Page /></div>, document.body)}
    </div>
  );
}

/** One game's sheet: level, size and pages, a preview, the answers (on the tablet only) and the print button. */
function GameSheet({ id, kidId, guestAge, canMark, onBack, onExtra }: { id: PrintId; kidId: string; guestAge?: AgeBand; canMark?: boolean; onBack: () => void; onExtra: (id: ExtraId) => void }) {
  const { progress } = useProgress();
  const { profiles } = useProfiles();
  const s = sheetFor(id);
  const young = (guestAge ?? profiles.kids.find((k) => k.id === kidId)?.age) === '5';
  const [choice, setChoice] = useState<PrintChoice>(() => startChoice(s, kidId, progress, young));
  const [answers, setAnswers] = useState(false);
  const [shown, setShown] = useState(0);
  const [printing, setPrinting] = usePrinting(s.game);

  const change = (patch: Partial<PrintChoice>) => {
    const next = { ...choice, ...patch };
    setChoice(next);
    saveChoice(kidId, id, next);
  };

  const perPage = tasksPerPage(s, choice.level, choice.density);
  const explainer = s.explain?.(choice.level) ?? null;
  const world = WORLDS.find((w) => w.id === s.world);
  const now = s.current(progress);
  const pages = pagesOf(s, choice, answers);
  const page = Math.min(shown, pages.length - 1);

  return (
    <div className={`pa-page ps-sheetpage ps-w--${s.world}`}>
      <nav className="ps-crumbs" aria-label="Hol vagy">
        <button type="button" className="pa-link ps-back" onClick={onBack}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Minden lap
        </button>
        <span aria-hidden="true">/</span>
        <span className="ps-crumbs__world">{world?.name}</span>
      </nav>

      <div className="ps-layout">
        <div className="ps-controls">
          <header className="ps-heading">
            <span className={`pa-tile ${TILES[id].tile}`} aria-hidden="true">
              {TILES[id].glyph}
            </span>
            <div>
              <h1 className="pa-h1">{s.game}</h1>
              <p className="pa-lead">{s.ask(choice.level)}</p>
            </div>
          </header>

          <section className="ps-settings" aria-label="Beállítások">
            <div className="ps-settings__part">
              <div className="ps-settings__head">
                <h2 className="pa-h2">Szint</h2>
                <span className={`ps-settings__note${choice.level === now ? ' is-now' : ''}`}>
                  {guestAge
                    ? choice.level === now
                      ? `Ezzel indulnak ${theAge(guestAge)}k`
                      : `${theAge(guestAge).replace('a', 'A')}k: ${now + 1}. szint`
                    : choice.level === now
                      ? 'Itt tart most a játékban'
                      : `A játékban: ${now + 1}. szint`}
                </span>
              </div>
              <Stepper
                label="Szint"
                value={`${choice.level + 1}. ${s.levels[choice.level]}`}
                dots={[choice.level, s.levels.length]}
                atMin={choice.level === 0}
                atMax={choice.level === s.levels.length - 1}
                onStep={(by) => change({ level: choice.level + by })}
              />
            </div>

            <div className="ps-settings__part">
              <h2 className="pa-h2" id="ps-size">
                Feladatok egy lapon
              </h2>
              <div className="pa-seg ps-seg" role="radiogroup" aria-labelledby="ps-size">
                {DENSITIES.map((d, i) => (
                  <button key={d.id} type="button" role="radio" aria-checked={choice.density === d.id} className={`pa-seg__btn${choice.density === d.id ? ' is-on' : ''}`} onClick={() => change({ density: d.id })}>
                    <span className={`ps-bars ps-bars--${i}`} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    {d.label}
                    <small>{tasksPerPage(s, choice.level, d.id)} feladat</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="ps-settings__part ps-settings__pages">
              <span className="pa-stack">
                <h2 className="pa-h2">Lapok</h2>
                <small>Minden lapon új feladatok.</small>
              </span>
              <Stepper label="Lapok" value={String(choice.pages)} atMin={choice.pages <= 1} atMax={choice.pages >= MAX_PAGES} onStep={(by) => change({ pages: choice.pages + by })} />
            </div>

            {explainer && (
              <div className="ps-settings__part">
                <Check
                  id="ps-explain"
                  checked={!!choice.explain}
                  onChange={(on) => change({ explain: on })}
                  title="Magyarázó lap az elejére"
                  hint={`„${explainer.title}” – amit a játék a „?” gombra elmagyaráz, egy külön lapon, feladatok nélkül.`}
                />
              </div>
            )}
          </section>

          <div className="ps-go">
            <div className="ps-go__sum">
              <b aria-live="polite">
                {choice.pages} lap · {choice.pages * perPage} feladat
              </b>
              <small>A4{choice.explain && explainer ? ' · magyarázó lappal' : ''} · megoldás nélkül</small>
            </div>
            {(s.reshuffles?.(choice.level) ?? true) && (
              <button type="button" className="pa-link ps-go__new" onClick={() => change({ batch: choice.batch + 1 })}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4v5h5M20 20v-5h-5" />
                  <path d="M5.5 15a7 7 0 0 0 12.4 2M18.5 9A7 7 0 0 0 6.1 7" />
                </svg>
                Új feladatok
              </button>
            )}
            <button type="button" className="pa-btn pa-btn--go ps-go__print" onClick={() => setPrinting(true)}>
              <PrintIcon />
              Nyomtatás
            </button>
          </div>

          <p className="pa-muted ps-note">
            A megoldások a kinyomtatott lapon nincsenek, csak a képernyőn látszanak: a lap QR-kódját telefonnal beolvasva bármikor megnézhetitek őket.
          </p>
          {id === 'path' && (
            <p className="pa-muted ps-note">
              Papíron is léptetnétek a robotot?{' '}
              <button type="button" className="pa-link ps-inline" onClick={() => onExtra('robot')}>
                Kis robot és parancskártyák
              </button>
            </p>
          )}
          {canMark && <DonePages s={s} choice={choice} name={kidName(profiles.kids.find((k) => k.id === kidId) ?? profiles.kids[0])} />}
        </div>

        <div className="ps-side">
          <div className="ps-side__bar">
            <div className="pa-seg pa-seg--pill" role="radiogroup" aria-label="Mit mutasson?">
              <button type="button" role="radio" aria-checked={!answers} className={`pa-seg__btn${!answers ? ' is-on' : ''}`} onClick={() => setAnswers(false)}>
                Feladatlap
              </button>
              <button type="button" role="radio" aria-checked={answers} className={`pa-seg__btn${answers ? ' is-on' : ''}`} onClick={() => setAnswers(true)}>
                Megoldások
              </button>
            </div>
            {pages.length > 1 && (
              <div className="ps-pager">
                <button type="button" className="ps-pager__btn" aria-label="Előző lap" disabled={page === 0} onClick={() => setShown(page - 1)}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <span aria-live="polite">
                  {page + 1} / {pages.length}
                </span>
                <button type="button" className="ps-pager__btn" aria-label="Következő lap" disabled={page >= pages.length - 1} onClick={() => setShown(page + 1)}>
                  <GoIcon />
                </button>
              </div>
            )}
          </div>
          {answers && <OtherAnswers spec={s} level={choice.level} />}
          <Preview>{[pages[page]]}</Preview>
        </div>
      </div>

      {printing && createPortal(<div className="ps-print">{pagesOf(s, choice, false)}</div>, document.body)}
    </div>
  );
}

type Shelf = WorldId | 'extras';

/** The first step's choices: each world, then the cut-out pages beside them. */
const SHELVES: { id: Shelf; name: string; about: string }[] = [
  ...WORLDS.map((w) => ({ id: w.id, name: w.name, about: `${w.guide} · ${w.about}` })),
  { id: 'extras', name: 'Kellékek', about: 'Kivágós lapok a feladatlapok mellé' }
];

function ShelfIcon({ id }: { id: Shelf }) {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {id === 'garden' && (
        <>
          <path d="M12 21V11" />
          <path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6z" />
          <path d="M12 11c0-4 3-6 7-6 0 4-3 6-7 6z" />
        </>
      )}
      {id === 'robot' && (
        <>
          <rect x="5" y="8" width="14" height="11" rx="3" />
          <path d="M12 8V4" />
          <circle cx="12" cy="3.5" r="1" />
          <circle cx="9.5" cy="13" r="1" />
          <circle cx="14.5" cy="13" r="1" />
          <path d="M2 12v3" />
          <path d="M22 12v3" />
        </>
      )}
      {id === 'tower' && (
        <>
          <path d="M12 3v2" />
          <path d="M7 21V9l5-4 5 4v12" />
          <circle cx="12" cy="12" r="2.6" />
          <path d="M5 21h14" />
        </>
      )}
      {id === 'studio' && (
        <>
          <path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-2 0-1.1-.9-1.6-.9-2.6 0-1 .8-1.6 1.9-1.6H17a4 4 0 0 0 4-4c0-4.2-4-7.8-9-7.8z" />
          <circle cx="7.5" cy="11" r="1.2" />
          <circle cx="10" cy="7" r="1.2" />
          <circle cx="15" cy="7.5" r="1.2" />
        </>
      )}
      {id === 'extras' && (
        <>
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M8.6 7.6L20 18M8.6 16.4L20 6" />
        </>
      )}
    </svg>
  );
}

function GoIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

/**
 * Printable sheets: every game on paper, for play without a device. In the parents' corner, and open to all from "Ki játszik?" and the home screens (PrintArea).
 * `canMark` only behind the parents' gate: marking a page earns stickers, so a child must not reach it.
 */
export function PrintPage({ kidId, guestAge, canMark }: { kidId: string; guestAge?: AgeBand; canMark?: boolean }) {
  const { progress } = useProgress();
  const { profiles } = useProfiles();
  const [open, setOpen] = useState<PrintId | null>(null);
  const [scanning, setScanning] = useState(false);
  // Opened over a game's sheet, the way back leads to that sheet again.
  const [extra, setExtra] = useState<ExtraId | null>(null);
  // The world the child plays now, until the grown-up picks another.
  const [shelf, setShelf] = useState<Shelf>(() => currentWorld(progress));
  // A card's own print button: the sheet as it would open, printed without opening it.
  const [quick, setQuick] = useState<{ title: string; pages: ReactNode[] } | null>(null);
  const [printing, setPrinting] = usePrinting(quick?.title ?? 'Nyomtatás');

  if (scanning && canMark) return <ScanSheet kidId={kidId} onBack={() => setScanning(false)} />;
  if (extra) return <ExtraSheet id={extra} onBack={() => setExtra(null)} />;
  if (open) return <GameSheet key={`${kidId}-${open}`} id={open} kidId={kidId} guestAge={guestAge} canMark={canMark} onBack={() => setOpen(null)} onExtra={setExtra} />;

  const young = (guestAge ?? profiles.kids.find((k) => k.id === kidId)?.age) === '5';
  const games = shelf === 'extras' ? [] : PRINT_SHEETS.filter((s) => s.world === shelf);
  const shown = SHELVES.find((x) => x.id === shelf)!;
  const print = (title: string, pages: ReactNode[]) => {
    setQuick({ title, pages });
    setPrinting(true);
  };
  const printGame = (s: PrintSpec<unknown>) => {
    const choice = startChoice(s, kidId, progress, young);
    // Kept, so the sheet opened later shows these same tasks and its pages can be marked done.
    saveChoice(kidId, s.id, choice);
    print(s.game, pagesOf(s, choice, false));
  };

  return (
    <div className={`pa-page ps-w--${shelf}`}>
      <header className="pa-head ps-top">
        <div>
          <h1 className="pa-h1">Nyomtatás</h1>
          <p className="pa-lead">
            {guestAge
              ? `Feladatlapok papírra, eszköz nélküli játékhoz. A lap ${theAge(guestAge)} gyerkőcöknek való kezdőszinten készül – ceruza és zsírkréta kell hozzá.`
              : 'Feladatlapok papírra, eszköz nélküli játékhoz. A lap a gyerkőc mostani szintjén készül – ceruza és zsírkréta kell hozzá.'}
          </p>
        </div>
        {canMark && (
          <section className="ps-scan" aria-labelledby="ps-scan">
            <span className="ps-scan__icon" aria-hidden="true">
              <ScanIcon />
            </span>
            <span className="pa-stack">
              <b id="ps-scan">Kész a lap?</b>
              <small>Olvasd be a QR-kódját: matrica jár érte.</small>
              <button type="button" className="pa-link ps-inline" onClick={() => setExtra('badges')}>
                Jelvények a kész lapokra
              </button>
            </span>
            <button type="button" className="pa-btn" onClick={() => setScanning(true)}>
              Beolvasás
            </button>
          </section>
        )}
      </header>

      <div className="ps-tabs" role="radiogroup" aria-label="Világok">
        {SHELVES.map((x) => {
          const on = x.id === shelf;
          const count = x.id === 'extras' ? `${EXTRAS.length} kivágós lap` : `${PRINT_SHEETS.filter((s) => s.world === x.id && !s.id.startsWith('mix')).length} játék + vegyes`;
          return (
            <button key={x.id} type="button" role="radio" aria-checked={on} className={`ps-tab ps-w--${x.id}${on ? ' is-on' : ''}`} onClick={() => setShelf(x.id)}>
              <span className="ps-tab__badge" aria-hidden="true">
                <ShelfIcon id={x.id} />
              </span>
              <span className="ps-tab__text">
                <span className="ps-tab__name">{x.name}</span>
                <span className="ps-tab__count">{count}</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="ps-games" aria-labelledby="ps-games">
        <div className="ps-games__head">
          <h2 className="ps-games__title" id="ps-games">
            {shelf === 'extras' ? 'Mit vágtok ki?' : `${shown.name} játékai`}
          </h2>
          <span className="ps-games__hint">{shelf === 'extras' ? 'Minden gyerkőcnek ugyanazok.' : 'A Nyomtatás a legutóbbi beállítással nyomtat; szintet, lapszámot a Beállításban választhatsz.'}</span>
        </div>
        <div className="ps-cards">
          {games.map((s) => {
            const level = savedChoice(kidId, s.id)?.level ?? s.current(progress);
            return (
              <article key={s.id} className="ps-card">
                <Thumb tile={TILES[s.id].tile} glyph={SHEET_TASKS[s.id] ?? TILES[s.id].glyph} />
                <div className="ps-card__body">
                  <h3>{s.game}</h3>
                  <span className="ps-card__level">
                    {`${level + 1}. ${s.levels[level]}`}
                    <span className="pa-dots" aria-hidden="true">
                      {s.levels.map((_, k) => (
                        <i key={k} className={k <= level ? (k === level ? 'is-now' : 'is-done') : ''} />
                      ))}
                    </span>
                  </span>
                  <span className="ps-card__ask">{s.ask(level)}</span>
                </div>
                <div className="ps-card__actions">
                  <button type="button" className="pa-btn pa-btn--quiet ps-card__open" onClick={() => setOpen(s.id)}>
                    Beállítás
                    <GoIcon />
                  </button>
                  <button type="button" className="pa-btn pa-btn--go" aria-label={`${s.game} nyomtatása`} onClick={() => printGame(s)}>
                    <PrintIcon />
                    Nyomtatás
                  </button>
                </div>
              </article>
            );
          })}
          {shelf === 'extras' &&
            EXTRAS.map((e) => (
              <article key={e.id} className="ps-card">
                <Thumb tile={EXTRA_TILES[e.id].tile} glyph={EXTRA_TILES[e.id].glyph} solo />
                <div className="ps-card__body">
                  <h3>{e.title}</h3>
                  <span className="ps-card__ask">{e.lead}</span>
                </div>
                <div className="ps-card__actions">
                  <button type="button" className="pa-btn pa-btn--quiet ps-card__open" onClick={() => setExtra(e.id)}>
                    Előnézet
                    <GoIcon />
                  </button>
                  <button type="button" className="pa-btn pa-btn--go" aria-label={`${e.title} nyomtatása`} onClick={() => print(e.title, [<e.Page key="page" />])}>
                    <PrintIcon />
                    Nyomtatás
                  </button>
                </div>
              </article>
            ))}
        </div>
      </section>

      {printing && quick && createPortal(<div className="ps-print">{quick.pages}</div>, document.body)}
    </div>
  );
}

/** A card's picture: a small sheet on the game's colour, its tasks drawn with the game's glyph. */
function Thumb({ tile, glyph, solo }: { tile: string; glyph: ReactNode; solo?: boolean }) {
  return (
    <span className={`ps-thumb ${tile}`} aria-hidden="true">
      <span className="ps-thumb__paper">
        <span className="ps-thumb__head">
          <i />
          <i />
        </span>
        {solo ? (
          <span className="ps-thumb__solo">{glyph}</span>
        ) : (
          <span className="ps-thumb__grid">
            {[0, 1, 2, 3].map((k) => (
              <span key={k}>{glyph}</span>
            ))}
          </span>
        )}
      </span>
    </span>
  );
}

function ScanIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
      <path d="M8 12h8" />
    </svg>
  );
}
