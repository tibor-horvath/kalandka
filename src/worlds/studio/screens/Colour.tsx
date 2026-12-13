import { useRef, useState, type PointerEvent } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { useSayOnOpen, type GuideLine } from '../../../components/round';
import { speak } from '../../../lib/speech';
import { buzz, chime, fanfare } from '../../../lib/sound';
import { useProgress } from '../../../state/progress';
import { INK, PAINTS } from '../art';
import { CRAYONS_X, PIC_SIZE, PIC_X, PIC_Y, buildColour, colourAt, coverageGrid, crayonSteps, inside, partAt, partDone } from '../games/colour';
import { BOARD_H, BOARD_W } from '../games/road';
import { accuracy, neededHelp, pathData, runs, starsFor, type Ink, type Pt } from '../games/track';
import { TIPS, doneLine, say } from '../games/words';
import { NextButton, PottySays, Stars, toBoard, usePenFirst } from './kit';

/** The crayons, each with the name Pötty says. */
const CRAYONS = PAINTS.map((fill, i) => ({ fill, name: ['piros', 'sárga', 'kék', 'zöld', 'rózsaszín', 'lila', 'narancs', 'türkiz'][i] }));

/** Where each crayon stands in the box: two columns of four. */
function crayonAt(i: number): Pt {
  return { x: CRAYONS_X + 70 + (i % 2) * 160, y: 80 + Math.floor(i / 2) * 120 };
}

/** A crayon lying in its box, its tip to the left; the one in hand pulled out a little, with a ring. */
function Crayon({ fill, at, on }: { fill: string; at: Pt; on: boolean }) {
  return (
    <g transform={`translate(${at.x - (on ? 18 : 0)} ${at.y})`}>
      {on && <rect x="-58" y="-40" width="152" height="80" rx="24" className="colour__crayon-ring" />}
      <path d="M-40 -18 L-62 0 L-40 18 Z" fill="#F2D3A8" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M-52 -8 L-62 0 L-52 8 Z" fill={fill} />
      <rect x="-40" y="-20" width="116" height="40" rx="8" fill={fill} stroke={INK} strokeWidth="3.5" />
      <path d="M-22 -20 V20 M58 -20 V20" stroke={INK} strokeWidth="3" opacity="0.35" />
    </g>
  );
}

interface Stroke {
  color: string;
  /** The part it started in: colour past that part's line is colour outside. */
  home: number;
  pts: Ink[];
}

/** Kifestő: colour every part of a picture with crayons of the child's choosing, keeping inside the lines. */
export function Colour({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('colour');
  const [round] = useState(() => buildColour(level, progress.games.colour.round));
  const { picture, parts, brush, need, patch } = round;
  const first = say('Válassz színt, és színezd ki a képet!', 'Válassz egy színt a dobozból, aztán színezd ki a kép minden részét. Vigyázz, a szín maradjon a vonalon belül!');
  const [line, setLine] = useState<GuideLine>(first);
  const [crayon, setCrayon] = useState(0);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [filled, setFilled] = useState<(string | null)[]>(() => parts.map(() => null));
  const [glow, setGlow] = useState<number | null>(null);
  /** The part whose line the crayon is past right now: its line turns orange, which says it without words. */
  const [out, setOut] = useState<number | null>(null);
  const [result, setResult] = useState<{ stars: 1 | 2 | 3 } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pen = usePenFirst();
  // The handlers work on these: several pointer events can come before React draws again.
  const live = useRef({
    drawing: null as number | null,
    last: null as Pt | null,
    strokes: [] as Stroke[],
    filled: parts.map(() => null) as (string | null)[],
    cov: coverageGrid(parts),
    cells: null as Uint8Array | null,
    count: parts.map(() => 0),
    asked: false,
    done: false,
    /** Pötty says the colour went outside once a picture; after that the orange line says it. */
    warned: false,
    out: null as number | null
  });
  const done = result !== null;
  /** How far past a part's line the crayon's middle may go and still be inside: its edge runs along the line. */
  const slack = brush * 0.55;

  useSayOnOpen(first.speech);

  const tell = (l: GuideLine) => {
    setLine(l);
    speak(l.speech);
  };

  const finish = () => {
    const L = live.current;
    L.done = true;
    L.drawing = null;
    const acc = accuracy(L.strokes.map((s) => s.pts));
    const stars = starsFor(acc);
    fanfare();
    buzz(40);
    setResult({ stars });
    setGlow(null);
    setOut(null);
    win(neededHelp(acc, L.asked));
    const base = doneLine(stars, 'a vonalon belül', TIPS.colour, 'Kész a kép!');
    tell(say(`${picture.name}! ${base.text}`, `Kész ${picture.name.replace(/^Egy/, 'egy')}! ${base.speech}`, base.mood, base.tone));
  };

  /** One short step of the crayon: its colour laid down, its part coloured in, a part done once most of it is. */
  const stepTo = (q: Pt) => {
    const L = live.current;
    const strokes = L.strokes;
    const cur = strokes[strokes.length - 1];
    const isIn = inside(parts, cur.home, q, slack);
    cur.pts = [...cur.pts, { x: q.x, y: q.y, inside: isIn }];
    const outNow = isIn ? null : cur.home;
    if (outNow !== L.out) {
      L.out = outNow;
      setOut(outNow);
    }
    if (!isIn) {
      if (!L.warned) {
        L.warned = true;
        tell(say('Hoppá, kiment! Maradj a vonalon belül.', 'Hoppá, a szín kiment a vonalon túlra. Lassíts egy kicsit, és maradj a vonalon belül!', 'think', 'oops'));
      }
      return;
    }
    if (L.filled[cur.home]) return;
    L.cells ??= new Uint8Array(L.cov.cell.length);
    const got = colourAt(L.cov, L.cells, q, brush, cur.home).get(cur.home) ?? 0;
    if (!got) return;
    L.count[cur.home] += got;
    if (!partDone(L.cov, L.cells, cur.home, L.count[cur.home], need, patch)) return;
    // This part is coloured: it fills in smoothly in the crayon's colour.
    L.filled = L.filled.map((c, k) => (k === cur.home ? cur.color : c));
    setFilled(L.filled);
    setGlow((g) => (g === cur.home ? null : g));
    if (L.filled.every(Boolean)) {
      finish();
      return;
    }
    chime();
    setLine(say(`Szép! Kész ${parts[cur.home].name}.`, `Szép! Kész ${parts[cur.home].name}.`, 'smile', 'good'));
  };

  const move = (raw: Pt) => {
    const L = live.current;
    const at = { x: Math.max(0, Math.min(CRAYONS_X - 10, raw.x)), y: Math.max(0, Math.min(BOARD_H, raw.y)) };
    for (const q of crayonSteps(L.last, at)) {
      if (L.done) return;
      L.last = q;
      stepTo(q);
    }
    setStrokes([...L.strokes]);
  };

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    const L = live.current;
    if (L.done || L.drawing !== null || !pen.accept(e)) return;
    const at = toBoard(svg.current, e);
    if (!at) return;
    // A crayon tapped in the box: that colour in hand.
    if (at.x >= CRAYONS_X) {
      const i = CRAYONS.findIndex((_, k) => {
        const c = crayonAt(k);
        return Math.abs(at.x - c.x) <= 78 && Math.abs(at.y - c.y) <= 56;
      });
      if (i >= 0) {
        setCrayon(i);
        speak(CRAYONS[i].name);
      }
      return;
    }
    // The stroke belongs to the part it starts in, or to the part whose line it starts on.
    let home = partAt(parts, at);
    if (home < 0) home = parts.findIndex((_, k) => inside(parts, k, at, slack));
    if (home < 0) {
      tell(say('A képen belül kezdd!', 'A kép belsejében kezdd a színezést, a vonalon belül!', 'think'));
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks: the crayon still colours while it stays over the board.
    }
    L.drawing = e.pointerId;
    L.last = null;
    L.strokes = [...L.strokes, { color: CRAYONS[crayon].fill, home, pts: [] }];
    if (line.tone === 'oops' || line.tone === 'good') setLine(first);
    move(at);
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (live.current.drawing !== e.pointerId) return;
    const events = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e]) {
      const at = toBoard(svg.current, ev);
      if (at) move(at);
    }
  };

  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    pen.lift(e);
    if (live.current.drawing !== e.pointerId) return;
    live.current.drawing = null;
    live.current.out = null;
    setOut(null);
  };

  const showPart = () => {
    const k = filled.findIndex((c) => !c);
    if (k < 0) return;
    live.current.asked = true;
    setGlow(k);
    tell(say(`Még ${parts[k].name} vár színre!`, `Nézd, még ${parts[k].name} vár színre. Színezd ki, a vonalon belül!`));
  };

  // The parts from the bottom up, so a spot sits on its wing and a window in its wall.
  const order = parts.map((_, k) => k).reverse();
  const w = brush * 2;

  return (
    <GameShell game="colour" className="screen--studio screen--colour" title="Kifestő" meter={meter} justSolved={done && !step?.helped} onBack={onBack} onReplay={() => speak(line.speech)}>
      <PottySays line={line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card studio-card--table">
            <svg
              ref={svg}
              className="studio-board"
              viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              role="img"
              aria-label={done ? `Kész kép: ${picture.name}` : `Kifestő: ${picture.name.toLowerCase()}, ${parts.length} rész`}
            >
              <rect x={PIC_X - 40} y={PIC_Y - 10} width={100 * PIC_SIZE + 80} height={100 * PIC_SIZE + 20} rx="26" className="colour__paper" />
              {order.map((k) => (
                <path key={k} d={parts[k].d} fill={filled[k] ?? '#FFFFFF'} className={filled[k] ? 'colour__fill' : undefined} />
              ))}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.88">
                {strokes.flatMap((s, i) =>
                  runs(s.pts)
                    // A coloured part's own strokes give way to its smooth fill; colour outside it stays.
                    .filter((r) => !(filled[s.home] && r.inside))
                    .map((r, j) => <path key={`${i}-${j}`} d={pathData(r.pts.length > 1 ? r.pts : [r.pts[0], r.pts[0]])} stroke={s.color} strokeWidth={w} />)
                )}
              </g>
              {order.map((k) => (
                <path key={k} d={parts[k].d} className={`colour__line${glow === k ? ' is-glow' : out === k ? ' is-out' : ''}`} />
              ))}
              <rect x={CRAYONS_X} y="20" width={BOARD_W - CRAYONS_X - 20} height={BOARD_H - 40} rx="26" className="colour__box" />
              {CRAYONS.map((c, i) => (
                <g key={c.fill} role="button" aria-label={`${c.name} zsírkréta`} aria-pressed={i === crayon}>
                  <Crayon fill={c.fill} at={crayonAt(i)} on={i === crayon} />
                </g>
              ))}
            </svg>
            {result && <Stars n={result.stars} />}
          </div>
        </FitBox>
      </div>
      {!done && <PeekButton label="Mutasd, mi maradt!" onClick={showPart} />}
      <NextButton show={done} onNext={goNext} />
    </GameShell>
  );
}
