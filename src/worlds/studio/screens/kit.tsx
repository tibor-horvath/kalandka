import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { GuideLine } from '../../../components/round';
import { GuideSays, NextButton as SharedNext } from '../../../components/round';
import { speak } from '../../../lib/speech';
import { buzz, chime, fanfare } from '../../../lib/sound';
import { useProgress } from '../../../state/progress';
import { TaskStar } from '../art';
import { BOARD_H, BOARD_W } from '../games/road';
import { accuracy, addInk, between, canGrab, catchUp, follow, neededHelp, pathData, rejudge, runs, starsFor, type Ink, type InkJudge, type Pt } from '../games/track';
import { COME_BACK, SHOWN, START_HERE, doneLine, starWords } from '../games/words';

// What the Festőműhely's drawing games share: Pötty's bubble, the board the line is drawn on, the finger (or pen)
// following a path, and the stars at the end.

/** Untouched this long, Pötty shows the way once more. */
const IDLE_MS = 9000;
/** Pötty says "come back" at most this often. */
const STRAY_TALK_MS = 4500;
/** The demo's speed along the path, in board units per second. */
const DEMO_SPEED = 260;
/** While the line is off the band, whether it has caught up further along is looked at no more often than this. */
const CATCH_UP_MS = 120;
/** After a pen lifts, touches are still taken for a resting palm this long. */
const PALM_MS = 800;

export function PottySays({ line, children }: { line: GuideLine; children?: ReactNode }) {
  return (
    <GuideSays line={line} guide="potty" className="studio-guide" guideWidth={58}>
      {children}
    </GuideSays>
  );
}

/** "Következő": on to the next task once this one is done. */
export function NextButton({ show, onNext, label = 'Következő' }: { show: boolean; onNext: () => void; label?: string }) {
  if (!show) return null;
  return (
    <div className="studio-next">
      <SharedNext onNext={onNext} label={label} look="studio" />
    </div>
  );
}

/** The stars a finished task earned, gold for each one earned and an outline for the rest. */
export function Stars({ n }: { n: number }) {
  return (
    <div className="studio-stars" role="img" aria-label={starWords(n)}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'studio-star is-on' : 'studio-star'} style={{ animationDelay: `${i * 0.18}s` }}>
          <TaskStar on={i < n} />
        </span>
      ))}
    </div>
  );
}

/** The board's point under a pointer event. */
export function toBoard(svg: SVGSVGElement | null, e: { clientX: number; clientY: number }): Pt | null {
  const m = svg?.getScreenCTM();
  if (!m) return null;
  const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: q.x, y: q.y };
}

/**
 * Pen first, palm second: once a pen touches the board, a touch is taken for the hand resting on the screen and
 * ignored while the pen draws and a moment after. The first pen of a task is remembered for the parents' notes.
 */
export function usePenFirst() {
  const { progress, update } = useProgress();
  const pen = useRef<{ id: number | null; until: number }>({ id: null, until: 0 });
  const accept = (e: PointerEvent) => {
    if (e.pointerType === 'pen') {
      if (!progress.penUsed) update((p) => (p.penUsed ? p : { ...p, penUsed: true }));
      pen.current = { id: e.pointerId, until: 0 };
      return true;
    }
    if (e.pointerType === 'touch' && (pen.current.id !== null || performance.now() < pen.current.until)) return false;
    return true;
  };
  const lift = (e: PointerEvent) => {
    if (e.pointerType === 'pen' && pen.current.id === e.pointerId) pen.current = { id: null, until: performance.now() + PALM_MS };
  };
  return { accept, lift };
}

export interface DrawingSpec {
  pts: Pt[];
  half: number;
  /** "az úton", "a vonalon": where the line should stay, in Pötty's lines. */
  where: string;
  /** "az útra", "a vonalra": where to come back to, in Pötty's call when the line wanders off. */
  back: string;
  /** "a piros pöttynél": where to start. */
  start: string;
  /** Pötty's first line, said on opening. */
  first: GuideLine;
  /** Shows the way by itself once when the task opens (the easy levels). */
  demoFirst: boolean;
  /**
   * Judges the line instead of the band (the maze). Off the band but judged inside, the child is trying a way: Pötty
   * does not call them back, the way back is not shown, and a touch may go on from the end of their own line.
   */
  judge?: InkJudge;
  /** The tip a one-star line gets after "Végigértél!": what to do differently, said as help, not blame. */
  tip: string;
  /**
   * Samples where the path breaks (Pontról pontra's two-part pictures): reaching one, the pen is let go, the progress
   * moves on to the next sample, the start of the next part, and Pötty says this line. The line may not run across.
   */
  breaks?: number[];
  onBreak?: () => GuideLine;
  /** The task is finished: its stars and whether it needed help; the screen saves the win and says its own line if it wants. */
  onDone: (result: { stars: 1 | 2 | 3; helped: boolean; acc: number }) => GuideLine | void;
}

/**
 * One drawing task: the finger or pen draws its own line, the progress point follows along the path while the line
 * stays near it, and when it reaches the end the line's share inside the band gives the stars. Off the path the
 * progress waits and Pötty calls the line back; a touch far from where the line goes on is not taken.
 */
export function useDrawing(spec: DrawingSpec) {
  const { pts: allPts, half } = spec;
  /** The path up to where the current part ends: the progress never runs past a break. */
  const partOf = (i: number) => {
    const end = spec.breaks?.find((b) => b >= i) ?? allPts.length - 1;
    return end === allPts.length - 1 ? allPts : allPts.slice(0, end + 1);
  };
  /** How far off the finger may be and still pull the line on; beyond, it is lost. */
  const reach = Math.max(half * 2, half + 46);
  const svg = useRef<SVGSVGElement>(null);
  const [idx, setIdx] = useState(0);
  const [ink, setInk] = useState<Ink[][]>([]);
  const [strayed, setStrayed] = useState(false);
  /** Off the band but inside by the judge: a try down another way (see DrawingSpec.judge). */
  const [exploring, setExploring] = useState(false);
  const [finger, setFinger] = useState<Pt | null>(null);
  const [demo, setDemo] = useState<number | null>(null);
  const [line, setLine] = useState<GuideLine>(spec.first);
  const [result, setResult] = useState<{ stars: 1 | 2 | 3; helped: boolean } | null>(null);
  const live = useRef({ idx: 0, drawing: null as number | null, ink: [] as Ink[][], asked: false, done: false, last: null as Pt | null });
  const lastStrayTalk = useRef(0);
  const lastCatchUp = useRef(0);
  const demoFrame = useRef<number | null>(null);
  const idle = useRef<number | null>(null);
  const pen = usePenFirst();

  const tell = (l: GuideLine) => {
    setLine(l);
    speak(l.speech);
  };

  const stopDemo = () => {
    if (demoFrame.current !== null) cancelAnimationFrame(demoFrame.current);
    demoFrame.current = null;
    setDemo(null);
  };

  /** A see-through marker runs the rest of the path once, from where the line is. */
  const runDemo = () => {
    stopDemo();
    if (live.current.drawing !== null || live.current.done) return;
    const from = live.current.idx;
    // To the end of the part being drawn: a two-part picture shows its second part once the pen is there.
    const end = partOf(from).length - 1;
    const t0 = performance.now();
    const tick = (now: number) => {
      const i = from + Math.floor(((now - t0) / 1000) * (DEMO_SPEED / 4));
      if (i > end + 13) {
        demoFrame.current = null;
        setDemo(null);
        return;
      }
      setDemo(Math.min(i, end));
      demoFrame.current = requestAnimationFrame(tick);
    };
    demoFrame.current = requestAnimationFrame(tick);
  };

  const armIdle = () => {
    if (idle.current !== null) window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      if (live.current.done || live.current.drawing !== null) return;
      tell(SHOWN);
      runDemo();
      armIdle();
    }, IDLE_MS);
  };

  useEffect(() => {
    speak(spec.first.speech);
    const t = spec.demoFirst ? window.setTimeout(runDemo, 1100) : undefined;
    armIdle();
    return () => {
      window.clearTimeout(t);
      if (demoFrame.current !== null) cancelAnimationFrame(demoFrame.current);
      if (idle.current !== null) window.clearTimeout(idle.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- One task per mount: App keys the screen by round.
  }, []);

  const finish = () => {
    live.current.done = true;
    live.current.drawing = null;
    stopDemo();
    if (idle.current !== null) window.clearTimeout(idle.current);
    const acc = accuracy(live.current.ink);
    const stars = starsFor(acc);
    const helped = neededHelp(acc, live.current.asked);
    fanfare();
    buzz(40);
    setResult({ stars, helped });
    setFinger(null);
    setStrayed(false);
    const own = spec.onDone({ stars, helped, acc });
    setExploring(false);
    tell(own ?? doneLine(stars, spec.where, spec.tip));
  };

  const move = (raw: Pt) => {
    // The pen may run past the board's edge while it is held: the line stops at the edge.
    const at = { x: Math.max(0, Math.min(BOARD_W, raw.x)), y: Math.max(0, Math.min(BOARD_H, raw.y)) };
    const from = live.current.last;
    live.current.last = at;
    const pointer = live.current.drawing;
    for (const q of between(from, at)) {
      // Finished, or let go at a break: the rest of this move is not drawn.
      if (live.current.done || live.current.drawing !== pointer) return;
      stepTo(q);
    }
  };

  /**
   * Whether the line, off the band at `at`, caught the progress up further along (see catchUp in track.ts): if so the
   * progress moves there, the line along the way is judged again, and at the end the task is finished.
   */
  const tryCatchUp = (at: Pt): boolean => {
    const from = live.current.idx;
    const part = partOf(from);
    const j = catchUp(part, from, at, half * 1.15, live.current.ink.flat(), half + 24);
    if (j === null) return false;
    live.current.ink = live.current.ink.map((stroke) => rejudge(stroke, part, from, j, half));
    setInk(live.current.ink);
    live.current.idx = j;
    setIdx(j);
    setStrayed(false);
    if (j === part.length - 1) endPart(j);
    return true;
  };

  /** The end of a part: the whole path's end finishes the task, a break lets the pen go for the next part. */
  const endPart = (j: number) => {
    if (j === allPts.length - 1) return finish();
    live.current.drawing = null;
    live.current.last = null;
    live.current.idx = j + 1;
    setIdx(j + 1);
    setFinger(null);
    setStrayed(false);
    stopDemo();
    chime();
    armIdle();
    if (spec.onBreak) tell(spec.onBreak());
  };

  /** One short step of the pen: its line drawn, the progress moved on while it is on the band. */
  const stepTo = (at: Pt) => {
    const { idx: from } = live.current;
    const part = partOf(from);
    // A little slack beyond the band's edge, for a line drawn right along it.
    const r = follow(part, from, at, reach, half * 1.15);
    setFinger(at);
    // The line is drawn wherever the pen goes, on the road or off it: off it, it counts as outside.
    const strokes = live.current.ink;
    const cur = strokes[strokes.length - 1] ?? [];
    const next = addInk(cur, part, at, half, { idx: from }, spec.judge);
    if (next !== cur) {
      live.current.ink = [...strokes.slice(0, -1), next];
      setInk(live.current.ink);
    }
    // Off the band, the way back is shown: where on the path the line goes on. A try judged inside is left alone.
    // Off the band here, but back on it further along after following the way: the progress catches up, and the line
    // drawn along that stretch is judged against it (see catchUp).
    if (r.off && !spec.judge) {
      const now = performance.now();
      if (now - lastCatchUp.current > CATCH_UP_MS) {
        lastCatchUp.current = now;
        if (tryCatchUp(at)) return;
      }
    }
    const trying = r.off && !!spec.judge && next.at(-1)?.inside === true;
    if (r.off !== strayed) setStrayed(r.off);
    if (trying !== exploring) setExploring(trying);
    if (trying) return;
    if (r.off) {
      const now = Date.now();
      if (now - lastStrayTalk.current > STRAY_TALK_MS) {
        lastStrayTalk.current = now;
        buzz(20);
        tell(COME_BACK(spec.back));
      }
      return;
    }
    if (r.idx === from) return;
    live.current.idx = r.idx;
    setIdx(r.idx);
    if (r.done) endPart(r.idx);
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (live.current.done || live.current.drawing !== null || !pen.accept(e)) return;
    const at = toBoard(svg.current, e);
    if (!at) return;
    stopDemo();
    armIdle();
    // With a judge, the line may also go on from where the child's own line ends (back out of a dead end).
    const end = spec.judge ? live.current.ink.at(-1)?.at(-1) : undefined;
    const fromOwn = !!end && end.inside && Math.hypot(end.x - at.x, end.y - at.y) <= reach && spec.judge!(at, end, false);
    if (!fromOwn && !canGrab(partOf(live.current.idx), live.current.idx, at, reach)) {
      tell(START_HERE(live.current.idx === 0 ? spec.start : 'a zöld pöttynél'));
      setFinger(at);
      setStrayed(true);
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks: the line still draws while it stays over the board.
    }
    live.current.drawing = e.pointerId;
    live.current.last = null;
    live.current.ink = [...live.current.ink, []];
    if (line.tone === 'oops' || line === SHOWN) setLine(spec.first);
    if (live.current.idx === 0 || spec.breaks?.includes(live.current.idx - 1)) chime();
    move(at);
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (live.current.drawing !== e.pointerId) return;
    // A pen reports more points than one event per frame: take them all, for a smoother line.
    const events = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e]) {
      if (live.current.done) return;
      const at = toBoard(svg.current, ev);
      if (at) move(at);
    }
  };

  const onPointerUp = (e: PointerEvent<SVGSVGElement>) => {
    pen.lift(e);
    if (live.current.drawing !== e.pointerId) return;
    live.current.drawing = null;
    // Lifted where the line ended (by the flag, say): the catch-up the throttle may have skipped is looked at once more.
    const end = live.current.last;
    if (end && !spec.judge && !live.current.done && tryCatchUp(end)) return;
    setFinger(null);
    // Lifted off the band: the point where the line goes on stays shown until the next start.
    armIdle();
  };

  const showWay = () => {
    live.current.asked = true;
    tell(SHOWN);
    runDemo();
  };

  return {
    svg,
    idx,
    /** The path up to the end of the part being drawn (the whole path but on a two-part picture). */
    part: partOf(idx),
    ink,
    strayed,
    exploring,
    finger,
    demo,
    line,
    tell,
    result,
    done: result !== null,
    showWay,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }
  };
}

export type Drawing = ReturnType<typeof useDrawing>;

/** The white board every drawing game draws on, fitted to the room under Pötty on phones. */
export function Board({ drawing, label, className = '', children }: { drawing: Drawing; label: string; className?: string; children: ReactNode }) {
  return (
    <svg
      ref={drawing.svg}
      className={`studio-board ${className}`.trim()}
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      role="img"
      aria-label={label}
      {...drawing.handlers}
    >
      {children}
    </svg>
  );
}

/** The child's own line: inside the band in the world's paint, outside it in soft orange. */
export function InkLine({ ink, color = '#2E86DE', width = 12 }: { ink: Ink[][]; color?: string; width?: number }) {
  return (
    <g className="studio-ink" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {ink.flatMap((stroke, s) =>
        runs(stroke).map((r, i) => (
          <path key={`${s}-${i}`} d={pathData(r.pts.length > 1 ? r.pts : [r.pts[0], r.pts[0]])} stroke={r.inside ? color : '#F08A24'} strokeWidth={width} />
        ))
      )}
    </g>
  );
}

/**
 * The way back while the line waits: the next stretch of path lit, a thread from the finger, and a green point
 * where the line goes on, like the start's, which stays until drawing starts again there.
 */
export function WayBack({ drawing, pts }: { drawing: Drawing; pts: Pt[] }) {
  if (!drawing.strayed || drawing.exploring || drawing.done) return null;
  const at = pts[Math.min(drawing.idx, pts.length - 1)];
  return (
    <g className="studio-wayback">
      <path d={pathData(pts.slice(drawing.idx, drawing.idx + 26))} className="studio-wayback__path" />
      {drawing.finger && <line x1={drawing.finger.x} y1={drawing.finger.y} x2={at.x} y2={at.y} className="studio-wayback__tether" />}
      <g className="studio-start" transform={`translate(${at.x} ${at.y})`}>
        <circle r="24" />
        <circle r="9" className="studio-start__core" />
      </g>
    </g>
  );
}

/** A see-through marker running the path once, while Pötty shows the way. */
export function DemoDot({ drawing, pts }: { drawing: Drawing; pts: Pt[] }) {
  if (drawing.demo === null || drawing.done) return null;
  const at = pts[Math.min(drawing.demo, pts.length - 1)];
  if (!at) return null;
  return <circle cx={at.x} cy={at.y} r="18" className="studio-demo" />;
}

/** Where the line starts (a green dot) until the drawing has begun. */
export function StartDot({ drawing, pts }: { drawing: Drawing; pts: Pt[] }) {
  if (drawing.idx > 0 || drawing.done) return null;
  return (
    <g className="studio-start" transform={`translate(${pts[0].x} ${pts[0].y})`}>
      <circle r="24" />
      <circle r="9" className="studio-start__core" />
    </g>
  );
}
