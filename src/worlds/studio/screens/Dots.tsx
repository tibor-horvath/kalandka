import { useEffect, useRef, useState } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { numberCount } from '../../../lib/numbers';
import { chime } from '../../../lib/sound';
import { useProgress } from '../../../state/progress';
import { today } from '../../../state/screenTime';
import { buildDots, dotAt, dotLabel, dotLabelSpoken, dotScale, dotsReached, guessChoices, pictureParts, type Detail, type DotPicture, type DotsRound } from '../games/dots';
import { BOARD_H, BOARD_W } from '../games/road';
import { pathData, starsFor, type Pt } from '../games/track';
import { TIPS, doneLine, say } from '../games/words';
import { Board, DemoDot, InkLine, NextButton, PottySays, Stars, WayBack, useDrawing } from './kit';

const INK = '#10233A';

/** Pötty's first line: which dots, in which order, and back to the first. */
function firstLine(round: DotsRound) {
  const { labels, parts } = round;
  const n = parts[0];
  const last = dotLabel(labels, n - 1);
  const lastSaid = dotLabelSpoken(labels, n - 1, numberCount);
  const twoParts = parts.length > 1 ? 'Ez a kép két részből áll. ' : '';
  if (labels === 'twos')
    return say(
      `${twoParts}Számolj kettesével: 2, 4, 6… egészen ${last}-ig, aztán vissza az elsőhöz!`,
      `${twoParts}Kösd össze a pontokat kettesével számolva: kettő, négy, hat, egészen ${lastSaid}ig, aztán vissza az elsőhöz. Mi lesz belőle?`
    );
  if (labels === 'letters')
    return say(
      `${twoParts}Kösd össze a pontokat ábécé sorrendben: A, B, C… egészen ${last}-ig, aztán vissza az A-hoz!`,
      `${twoParts}Kösd össze a pontokat ábécé sorrendben: á, bé, cé, egészen ${lastSaid}-ig, aztán vissza az á-hoz. Mi lesz belőle?`
    );
  return say(
    `${twoParts}Kösd össze a pontokat 1-től ${n}-ig, és vissza az 1-eshez!`,
    `${twoParts}Kösd össze a pontokat sorban, egytől ${numberCount(n)}ig, aztán vissza az egyeshez. Mi lesz belőle?`
  );
}

/** A picture's little extras, drawn on once it is finished. */
function Details({ details }: { details: Detail[] }) {
  return (
    <g className="dots__details" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
      {details.map((dt, i) => {
        if ('c' in dt) {
          const at = dotAt([dt.c[0], dt.c[1]]);
          return <circle key={i} cx={at.x} cy={at.y} r={dotScale(dt.c[2])} fill={dt.fill ?? 'none'} />;
        }
        const pts = dt.l.map(dotAt);
        return <path key={i} d={pathData(pts) + (dt.fill ? 'Z' : '')} fill={dt.fill ?? 'none'} />;
      })}
    </g>
  );
}

/** The guess tiles' place: the free strip right of the picture. */
const GUESS = { x: 790, y: 28, size: 150, gap: 14 };

/** "Mi lesz belőle?": three shapes to tap, halfway through. A tap here never starts a line. */
function GuessTiles({ choices, picked, onPick }: { choices: DotPicture[]; picked: string | null; onPick: (id: string) => void }) {
  const k = GUESS.size / 110;
  return (
    <g className="dots-guess" onPointerDown={(e) => e.stopPropagation()}>
      {choices.map((q, i) => {
        const y = GUESS.y + i * (GUESS.size + GUESS.gap);
        const shape = (part: [number, number][]) => pathData(part.map(([px, py]) => ({ x: GUESS.x + (px + 5) * k, y: y + (py + 5) * k }))) + 'Z';
        return (
          <g
            key={q.id}
            role="button"
            aria-label={q.name}
            tabIndex={0}
            className={`dots-guess__tile${picked === q.id ? ' is-picked' : ''}`}
            onClick={() => onPick(q.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(q.id)}
          >
            <rect x={GUESS.x} y={y} width={GUESS.size} height={GUESS.size} rx={18} />
            <path d={shape(q.dots)} className="dots-guess__shape" />
            {q.more && <path d={shape(q.more.dots)} className="dots-guess__shape" />}
          </g>
        );
      })}
    </g>
  );
}

/** Pontról pontra: draw from dot to dot in order, and back to the first, until a picture appears. */
export function Dots({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('dots');
  const roundNo = progress.games.dots.round;
  const [round] = useState(() => buildDots(level, roundNo, today()));
  const { pts, half, dots, marks, order, breaks, picture, dot, ringAfter, labels, lane } = round;
  const n = dots.length;
  const [choices] = useState(() => guessChoices(picture, roundNo + level * 7));
  const [guess, setGuess] = useState<string | null>(null);
  const guessRef = useRef<string | null>(null);
  const d = useDrawing({
    pts,
    half,
    where: 'a pontok között',
    back: 'a pontok közé',
    start: labels === 'letters' ? 'az A-nál' : labels === 'twos' ? 'a kettesnél' : 'az egyesnél',
    first: firstLine(round),
    demoFirst: false,
    tip: TIPS.dots,
    breaks,
    onBreak: () => say('Most emeld fel a ceruzát! A következő rész a zöld pöttynél kezdődik.', 'Most emeld fel a ceruzát! A kép következő része a zöld pöttynél kezdődik.'),
    onDone: ({ helped, acc }) => {
      win(helped);
      const base = doneLine(starsFor(acc), 'a pontok között', TIPS.dots, 'Összekötötted!');
      const right = guessRef.current === picture.id ? 'Kitaláltad! ' : '';
      return say(`${right}${picture.name}! ${base.text}`, `${right}${picture.name}! ${base.speech}`, base.mood, base.tone);
    }
  });
  // Every dot reached chimes once; the last line of a part goes back to its first dot, which then counts again.
  const reached = Math.min(marks.length, dotsReached(marks, d.idx));
  const heard = useRef(1);
  useEffect(() => {
    if (reached > heard.current) {
      heard.current = reached;
      chime();
    }
  }, [reached]);
  const nextMark = d.done || reached >= marks.length ? -1 : reached;
  const next = nextMark < 0 ? -1 : order[nextMark];
  const doneDots = new Set(order.slice(0, reached));
  // From the third level the child finds the next label first: its ring, and the line to it, show only after a pause,
  // or once the line has wandered off the band, or when the child asks to be shown; then they stay till the dot.
  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (ringAfter === 0) return;
    setLit(false);
    const t = window.setTimeout(() => setLit(true), ringAfter);
    return () => window.clearTimeout(t);
  }, [reached, ringAfter]);
  useEffect(() => {
    if (d.strayed) setLit(true);
  }, [d.strayed]);
  const ring = ringAfter === 0 || lit;
  const parts = pictureParts(picture);
  // A new part starts at the sample after a break: a green point marks it until the line sets off from there.
  const partStart = !d.done && breaks.includes(d.idx - 1) ? pts[d.idx] : null;
  // The line to the next dot, unless the next dot starts a new part (the pen jumps there).
  const nextLane = nextMark > 0 && marks[nextMark] - marks[nextMark - 1] > 1 ? pts.slice(marks[nextMark - 1], marks[nextMark] + 1) : null;
  // Halfway through, Pötty asks what it will be: three shapes to tap, or just go on drawing.
  const asking = round.guess && !d.done && guess === null && reached * 2 >= marks.length;
  const asked = useRef(false);
  useEffect(() => {
    if (asking && !asked.current) {
      asked.current = true;
      d.tell(say('Mit gondolsz, mi lesz belőle? Bökj rá egy képre, vagy rajzolj tovább!', 'Mit gondolsz, mi lesz belőle? Bökj rá egy képre, vagy rajzolj tovább!'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Asked once, when halfway.
  }, [asking]);
  const pick = (id: string) => {
    guessRef.current = id;
    setGuess(id);
    d.tell(say('Meglátjuk! Rajzolj tovább!', 'Meglátjuk! Rajzolj tovább!'));
  };
  const [peeked, setPeeked] = useState(false);

  return (
    <GameShell game="dots" className="screen--studio screen--dots" title="Pontról pontra" meter={meter} justSolved={d.done && !step?.helped} onBack={onBack} onReplay={() => d.tell(d.line)}>
      <PottySays line={d.line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card">
            <Board drawing={d} label={d.done ? `${picture.name}, ${n} pontból` : `Pontról pontra: ${n} pont`}>
              {d.done && (
                <g className="dots__fill">
                  {parts.map((part, k) => (
                    <path key={k} d={pathData([...part, part[0]]) + 'Z'} fill={k === 0 ? picture.fill : picture.more!.fill} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
                  ))}
                </g>
              )}
              {!d.done && lane === 'all' && parts.map((part, k) => <path key={k} d={pathData([...part, part[0]])} className="dots__lane" strokeWidth={half * 2} />)}
              {!d.done && lane === 'next' && (ring || peeked) && nextLane && <path d={pathData(nextLane)} className="dots__lane dots__lane--next" strokeWidth={half * 2} />}
              <InkLine ink={d.ink} color="#7A4FB5" width={9} />
              {d.done && picture.details && <Details details={picture.details} />}
              <WayBack drawing={d} pts={d.part} />
              <DemoDot drawing={d} pts={d.part} />
              {partStart && !d.finger && (
                <g className="studio-start" transform={`translate(${partStart.x} ${partStart.y})`}>
                  <circle r={dot + 12} />
                </g>
              )}
              {dots.map((q: Pt, i) =>
                d.done ? (
                  <circle key={i} cx={q.x} cy={q.y} r={4} fill={INK} />
                ) : (
                  <g key={i} transform={`translate(${q.x} ${q.y})`} className={`dots__dot${doneDots.has(i) ? ' is-done' : ''}${i === next && ring ? ' is-next' : ''}`}>
                    {i === next && ring && <circle r={dot + 10} className="dots__ring" />}
                    <circle r={dot} />
                    <text y={dot * 0.36} fontSize={dot * (dotLabel(labels, i).length > 1 ? 0.95 : 1.05)}>
                      {dotLabel(labels, i)}
                    </text>
                  </g>
                )
              )}
              {(asking || (guess !== null && !d.done)) && <GuessTiles choices={choices} picked={guess} onPick={guess === null ? pick : () => {}} />}
            </Board>
            {d.result && <Stars n={d.result.stars} />}
          </div>
        </FitBox>
      </div>
      {!d.done && (
        <PeekButton
          label="Mutasd, merre megy!"
          onClick={() => {
            setLit(true);
            setPeeked(true);
            d.showWay();
          }}
        />
      )}
      <NextButton show={d.done} onNext={goNext} />
    </GameShell>
  );
}
