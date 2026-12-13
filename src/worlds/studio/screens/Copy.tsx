import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { useSayOnOpen, type GuideLine } from '../../../components/round';
import { speak } from '../../../lib/speech';
import { buzz, chime, fanfare } from '../../../lib/sound';
import { useProgress } from '../../../state/progress';
import { today } from '../../../state/screenTime';
import { INK, PAINTS } from '../art';
import {
  BUTTON_R,
  CARD,
  ERASER,
  PAD,
  TICK,
  buildCopy,
  copyHelped,
  copyReady,
  copyFit,
  copyStars,
  onCard,
  stretches,
  scoreCopy
} from '../games/copy';
import { BOARD_H, BOARD_W } from '../games/road';
import { STEP, pathData, resample, type Pt } from '../games/track';
import { TIPS, say } from '../games/words';
import { NextButton, PottySays, Stars, toBoard, usePenFirst } from './kit';

/** The demo's speed along the model's strokes, in board units per second. */
const DEMO_SPEED = 300;
/** Nothing drawn this long: Pötty shows once how the shape is drawn. */
const IDLE_MS = 12000;

const COPY_PAINTS = PAINTS.slice(0, 6).filter((c) => c !== '#FFC93C');

/** Formamásoló: draw the shape on the card again on the empty sheet, with no line to follow. */
export function Copy({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('copy');
  // Today's few shapes of the level, practised again and again; another day brings others.
  const [round] = useState(() => buildCopy(level, progress.games.copy.round, today()));
  const { shape, tol } = round;
  const color = COPY_PAINTS[progress.games.copy.round % COPY_PAINTS.length];
  const first = say(`Rajzolj ${shape.ask}, mint a mintán!`, `Nézd a mintát! Rajzolj ${shape.ask} ugyanilyenre a nagy lapra. Ha kész vagy, nyomd meg a pipát.`);
  const [line, setLine] = useState<GuideLine>(first);
  const [ink, setInk] = useState<Pt[][]>([]);
  const [demo, setDemo] = useState<number | null>(null);
  const [result, setResult] = useState<{ stars: 1 | 2 | 3; ghost: Pt[][] } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pen = usePenFirst();
  const live = useRef({ drawing: null as number | null, ink: [] as Pt[][], asked: false, done: false });
  const demoFrame = useRef<number | null>(null);
  const idle = useRef<number | null>(null);
  const done = result !== null;

  // The model on the card, its strokes in drawing order, sampled for the demo.
  const model = shape.strokes.map((s) => resample(s.map(onCard)));
  const modelLength = model.reduce((n, s) => n + s.length, 0);

  useSayOnOpen(first.speech);

  const tell = (l: GuideLine) => {
    setLine(l);
    speak(l.speech);
  };

  const stopDemo = () => {
    if (demoFrame.current !== null) cancelAnimationFrame(demoFrame.current);
    demoFrame.current = null;
    setDemo(null);
  };

  /** The model drawn once more on the card, stroke after stroke, the way it is drawn. */
  const runDemo = () => {
    stopDemo();
    const t0 = performance.now();
    const tick = (now: number) => {
      const i = Math.floor(((now - t0) / 1000) * (DEMO_SPEED / STEP));
      if (i > modelLength + 20) {
        demoFrame.current = null;
        setDemo(null);
        return;
      }
      setDemo(Math.min(i, modelLength));
      demoFrame.current = requestAnimationFrame(tick);
    };
    demoFrame.current = requestAnimationFrame(tick);
  };

  const armIdle = () => {
    if (idle.current !== null) window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      if (live.current.done || live.current.drawing !== null || live.current.ink.length) return;
      tell(say('Nézd, így rajzolom! Most te jössz.', 'Nézd, megmutatom, hogyan rajzolom. Most te jössz!'));
      runDemo();
    }, IDLE_MS);
  };

  useEffect(() => {
    // On the first level Pötty draws the shape once before the child does: copying starts from watching.
    const t = level === 0 ? window.setTimeout(runDemo, 1400) : undefined;
    armIdle();
    return () => {
      window.clearTimeout(t);
      if (demoFrame.current !== null) cancelAnimationFrame(demoFrame.current);
      if (idle.current !== null) window.clearTimeout(idle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- One task per mount: App keys the screen by round.
  }, []);

  const erase = () => {
    live.current.ink = [];
    setInk([]);
    setLine(first);
    armIdle();
  };

  /** The tick: the copy is judged, or Pötty says what it still needs (without counting it against the child). */
  const check = () => {
    const L = live.current;
    const score = scoreCopy(shape, L.ink, tol);
    const ready = copyReady(L.ink, score);
    if (ready === 'small') {
      buzz(20);
      tell(say('Rajzold nagyobbra!', 'Ez még nagyon kicsi. Rajzold nagyobbra, akkorára, mint a minta!', 'think', 'oops'));
      return;
    }
    if (ready === 'missing') {
      buzz(20);
      tell(say('Még hiányzik valami. Nézd a mintát!', 'Még hiányzik valami. Nézd meg jól a mintát: minden része megvan?', 'think', 'oops'));
      return;
    }
    L.done = true;
    stopDemo();
    if (idle.current !== null) window.clearTimeout(idle.current);
    const stars = copyStars(score.match);
    // The model laid over the copy, at its size, so the child sees where the two meet.
    const { back } = copyFit(L.ink.flatMap((s) => resample(s)), shape.strokes.flat(), score.turn, stretches(shape));
    setResult({ stars, ghost: shape.strokes.map((s) => resample(s, 2).map(back)) });
    fanfare();
    buzz(40);
    win(copyHelped(score.match, L.asked));
    if (stars === 3) tell(say(`${shape.name}! Pont olyan, mint a minta.`, `${shape.name}! Csodás, pont olyan, mint a minta. Nagyon ügyes a kezed!`, 'cheer', 'good'));
    else if (stars === 2) tell(say(`${shape.name}! Nagyon hasonlít.`, `${shape.name}! Ügyes vagy, nagyon hasonlít a mintára.`, 'cheer', 'good'));
    else {
      // One concrete tip, by what the copy lacked: stray lines, or parts not where the model has them.
      const tip = score.onModel < score.cover ? 'Csak azt rajzold, ami a mintán is ott van.' : TIPS.copy;
      tell(say(`Kész! ${tip}`, `Kész, lerajzoltad! ${tip}`, 'smile', 'good'));
    }
  };

  const inPad = (q: Pt) => q.x >= PAD.x && q.x <= PAD.x + PAD.w && q.y >= PAD.y && q.y <= PAD.y + PAD.h;
  const clampPad = (q: Pt): Pt => ({ x: Math.max(PAD.x, Math.min(PAD.x + PAD.w, q.x)), y: Math.max(PAD.y, Math.min(PAD.y + PAD.h, q.y)) });

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    const L = live.current;
    if (L.done || L.drawing !== null || !pen.accept(e)) return;
    const at = toBoard(svg.current, e);
    if (!at) return;
    if (L.ink.length && Math.hypot(at.x - TICK.x, at.y - TICK.y) <= BUTTON_R + 8) return check();
    if (L.ink.length && Math.hypot(at.x - ERASER.x, at.y - ERASER.y) <= BUTTON_R + 8) return erase();
    if (!inPad(at)) {
      if (at.x < PAD.x) tell(say('A nagy lapra rajzolj!', 'A mintát nézd, és a nagy, üres lapra rajzolj!', 'think'));
      return;
    }
    stopDemo();
    if (idle.current !== null) window.clearTimeout(idle.current);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks: the line still draws while it stays over the board.
    }
    L.drawing = e.pointerId;
    L.ink = [...L.ink, [at]];
    setInk(L.ink);
    if (L.ink.length === 1) chime();
    if (line.tone === 'oops') setLine(first);
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const L = live.current;
    if (L.drawing !== e.pointerId) return;
    const events = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
    let changed = false;
    for (const ev of events.length ? events : [e]) {
      const raw = toBoard(svg.current, ev);
      if (!raw) continue;
      const at = clampPad(raw);
      const cur = L.ink[L.ink.length - 1];
      const last = cur[cur.length - 1];
      if (Math.hypot(at.x - last.x, at.y - last.y) < STEP) continue;
      cur.push(at);
      changed = true;
    }
    if (changed) setInk([...L.ink]);
  };

  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    pen.lift(e);
    const L = live.current;
    if (L.drawing !== e.pointerId) return;
    L.drawing = null;
    // After the first stroke, Pötty says once where the tick is.
    if (L.ink.length === 1 && !L.done) setLine(say('Ha kész vagy, nyomd meg a pipát!', 'Ha kész vagy, nyomd meg a zöld pipát!'));
  };

  const showHow = () => {
    live.current.asked = true;
    tell(say('Nézd, így rajzolom! Most te jössz.', 'Nézd, megmutatom, hogyan rajzolom. Most te jössz!'));
    runDemo();
  };

  // The demo's strokes so far, and its pen.
  let left = demo ?? 0;
  const demoStrokes = demo === null ? [] : model.map((s) => {
    const part = s.slice(0, Math.max(0, Math.min(s.length, left)));
    left -= s.length;
    return part;
  });
  const demoPen = demo === null ? null : demoStrokes.flat().at(-1) ?? model[0][0];

  return (
    <GameShell game="copy" className="screen--studio screen--copy" title="Formamásoló" meter={meter} justSolved={done && !step?.helped} onBack={onBack} onReplay={() => speak(line.speech)}>
      <PottySays line={line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card">
            <svg
              ref={svg}
              className="studio-board"
              viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              role="img"
              aria-label={done ? `Kész másolat: ${shape.name.toLowerCase()}` : `Formamásoló: ${shape.name.toLowerCase()}`}
            >
              {/* the model card */}
              <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx="26" className="copy__card" />
              <g className={demo === null ? 'copy__model' : 'copy__model is-faint'} fill="none" strokeLinecap="round" strokeLinejoin="round">
                {model.map((s, i) => (
                  <path key={i} d={pathData(s)} />
                ))}
              </g>
              {demoStrokes.length > 0 && (
                <g className="copy__demo" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  {demoStrokes.filter((s) => s.length > 1).map((s, i) => (
                    <path key={i} d={pathData(s)} />
                  ))}
                  {demoPen && <circle cx={demoPen.x} cy={demoPen.y} r="16" className="studio-demo" />}
                </g>
              )}
              {/* the empty sheet */}
              <rect x={PAD.x} y={PAD.y} width={PAD.w} height={PAD.h} rx="26" className="copy__pad" />
              <clipPath id="copy-pad">
                <rect x={PAD.x} y={PAD.y} width={PAD.w} height={PAD.h} rx="26" />
              </clipPath>
              <g fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                {ink.map((s, i) => (
                  <path key={i} d={pathData(s.length > 1 ? s : [s[0], s[0]])} />
                ))}
              </g>
              {result && (
                <g className="copy__ghost" clipPath="url(#copy-pad)" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  {result.ghost.map((s, i) => (
                    <path key={i} d={pathData(s)} />
                  ))}
                </g>
              )}
              {ink.length > 0 && !done && (
                <>
                  <g role="button" aria-label="Radír: újrakezdem" className="copy__btn copy__btn--erase" transform={`translate(${ERASER.x} ${ERASER.y})`}>
                    <circle r={BUTTON_R} />
                    <g transform="rotate(-35)">
                      <rect x="-22" y="-11" width="44" height="22" rx="5" fill="#F59AB0" stroke={INK} strokeWidth="3.5" />
                      <path d="M4 -11 V11" stroke={INK} strokeWidth="3" />
                    </g>
                  </g>
                  <g role="button" aria-label="Kész" className="copy__btn copy__btn--done" transform={`translate(${TICK.x} ${TICK.y})`}>
                    <circle r={BUTTON_R + 6} />
                    <path d="M-18 2 L-5 15 L19 -12" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </>
              )}
            </svg>
            {result && <Stars n={result.stars} />}
          </div>
        </FitBox>
      </div>
      {!done && <PeekButton label="Mutasd, hogyan kell!" onClick={showHow} />}
      <NextButton show={done} onNext={goNext} />
    </GameShell>
  );
}
