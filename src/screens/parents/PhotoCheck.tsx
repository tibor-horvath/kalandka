import { useRef, useState } from 'react';
import type { PrintSpec } from '../../print/sheet';
import { grayUrl, photoGray, svgGray } from '../../print/photo/browser';
import { UNIT, readPage, type ReadTask } from '../../print/photo/read';
import type { PhotoTrace } from '../../print/photo/trace';
import { TaskStar } from '../../worlds/studio/art';

const CAMERA = (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);

type State = { kind: 'idle' } | { kind: 'reading' } | { kind: 'failed'; reason: 'marks' | 'fit' | 'photo' } | { kind: 'read'; tasks: ReadTask[] };

const FAILED: Record<'marks' | 'fit' | 'photo', string> = {
  marks: 'Nem találom a feladatok sarkában a fekete négyzeteket. Fotózd a lapot felülről, egészben, jó fényben, hogy minden négyzet látsszon.',
  fit: 'A fotó nem illik erre a lapra. Ugyanezt a lapot fotózd le, egészben.',
  photo: 'Ezt a fotót nem sikerült megnyitni. Próbáld újra.'
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

/**
 * Checking the drawing tasks of a finished page from a photo: the grown-up photographs the page, each task is found by
 * its corner marks and straightened, the pencil line is found on it and scored like a line drawn in the app. Each task
 * is drawn again with the child's line on it (green in the band, orange outside), with its stars, and marked right
 * or wrong for the grown-up to confirm or change below. The photo is not kept: only the marks are.
 */
export function PhotoCheck({ spec, tasks, onJudge }: { spec: PrintSpec<unknown>; tasks: unknown[]; onJudge: (i: number, right: boolean) => void }) {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [shown, setShown] = useState<number | null>(null);
  const prints = useRef<(HTMLDivElement | null)[]>([]);
  const traceOf = spec.trace;
  if (!traceOf) return null;
  const traces = tasks.map((t) => traceOf(t)).filter((t): t is PhotoTrace => t !== null);
  if (traces.length !== tasks.length) return null;
  const { Task } = spec;

  const read = async (file: File) => {
    setState({ kind: 'reading' });
    setShown(null);
    // Let the "reading" line show before the work starts.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const photo = await photoGray(file);
      const templates = await Promise.all(
        traces.map((t, i) => {
          const svg = prints.current[i]?.querySelector('svg');
          if (!svg) throw new Error('no print');
          return svgGray(svg, Math.round(t.w / UNIT), Math.round(t.h / UNIT));
        })
      );
      const page = readPage(photo, templates, traces);
      if (!page.ok) {
        setState({ kind: 'failed', reason: page.reason });
        return;
      }
      page.tasks.forEach((t, i) => onJudge(i, t.result.right));
      setState({ kind: 'read', tasks: page.tasks });
    } catch {
      setState({ kind: 'failed', reason: 'photo' });
    }
  };

  return (
    <section className="phc" aria-labelledby="phc-title">
      <div className="phc__head">
        <div>
          <h2 id="phc-title" className="phc__title">
            Ellenőrzés fotóról
          </h2>
          <p className="phc__lead">Fotózd le a kész lapot felülről, egészben. Megkeresem rajta a ceruzavonalat, és megmérem, mennyi maradt a sávban – mint a játékban.</p>
        </div>
        <label className={`pa-btn phc__shoot${state.kind === 'reading' ? ' is-busy' : ''}`}>
          {CAMERA}
          {state.kind === 'read' ? 'Új fotó' : 'Fotó a lapról'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            disabled={state.kind === 'reading'}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void read(file);
            }}
          />
        </label>
      </div>

      {state.kind === 'reading' && (
        <p className="phc__note" role="status">
          A lap olvasása…
        </p>
      )}
      {state.kind === 'failed' && (
        <p className="phc__note phc__note--warn" role="alert">
          {FAILED[state.reason]}
        </p>
      )}

      <ol className="phc__tasks">
        {tasks.map((task, i) => {
          const got = state.kind === 'read' ? state.tasks[i] : null;
          const r = got?.result;
          return (
            <li key={i} className="phc__task">
              <div className="phc__art" ref={(el) => void (prints.current[i] = el)}>
                <Task task={task} answers={false} />
              </div>
              {got && r && (
                <>
                  <svg className="phc__ink" viewBox={`0 0 ${traces[i].w} ${traces[i].h}`} aria-hidden="true">
                    {shown === i && <image href={grayUrl(got.board)} x="0" y="0" width={traces[i].w} height={traces[i].h} preserveAspectRatio="none" />}
                    {r.ink.map((p, k) => (
                      <circle key={k} cx={p.x} cy={p.y} r="4.5" fill={p.inside ? '#2F9E44' : '#F08A24'} />
                    ))}
                  </svg>
                  <div className="phc__score">
                    <span className="phc__stars" role="img" aria-label={`${r.stars} csillag`}>
                      {[0, 1, 2].map((k) => (
                        <TaskStar key={k} on={k < r.stars} size={30} />
                      ))}
                    </span>
                    <span className="phc__nums">
                      {r.empty ? 'Nem találtam rajta vonalat.' : `A sávban: ${pct(r.accuracy)} · végigért: ${pct(r.coverage)}`}
                    </span>
                    <span className={`phc__verdict${r.right ? ' is-good' : ''}`}>{r.right ? 'Jó' : 'Még gyakorolja'}</span>
                    <button type="button" className="phc__photo" aria-pressed={shown === i} onClick={() => setShown(shown === i ? null : i)}>
                      {shown === i ? 'Rajz' : 'Fotó'}
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
