import { useRef, useState, type PointerEvent } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { speak } from '../../../lib/speech';
import { buzz, chime, fanfare } from '../../../lib/sound';
import { useProgress } from '../../../state/progress';
import { INK } from '../art';
import { BEAD_COLORS, NEEDLE, STRING_END, TRAY, beadStars, buildBeads, onTip, threadedAt, type BeadColor } from '../games/beads';
import { BOARD_H, BOARD_W } from '../games/road';
import type { Pt } from '../games/track';
import { say } from '../games/words';
import { useSayOnOpen, type GuideLine } from '../../../components/round';
import { article } from '../../../lib/numbers';
import { NextButton, PottySays, Stars } from './kit';

/** Beads that went back to the tray, more than this, and the row needed help. */
const HELP_AFTER = 2;

function Bead({ color, r, at, className = '' }: { color: BeadColor; r: number; at: Pt; className?: string }) {
  return (
    <g transform={`translate(${at.x} ${at.y})`} className={`bead ${className}`.trim()}>
      <circle r={r} fill={BEAD_COLORS[color].fill} stroke={INK} strokeWidth="3" />
      <ellipse rx={r * 0.18} ry={r * 0.42} fill="#FFFFFF" opacity="0.85" />
      <circle cx={-r * 0.4} cy={-r * 0.4} r={r * 0.16} fill="#FFFFFF" />
    </g>
  );
}

/** Gyöngyfűzés: carry each bead to the needle's tip, in the order on the pattern card. */
export function Beads({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('beads');
  const [round] = useState(() => buildBeads(level, progress.games.beads.round));
  const { pattern, tray, bead, target } = round;
  const first = say('Fűzd fel a gyöngyöket a minta szerint!', `Nézd a mintát! Vidd a ${BEAD_COLORS[pattern[0]].name} gyöngyöt a tű hegyére, és ott engedd el.`);
  const [line, setLine] = useState<GuideLine>(first);
  const [threaded, setThreaded] = useState<number[]>([]);
  const [drag, setDragState] = useState<{ id: number; at: Pt; pointer: number } | null>(null);
  // The handlers read the bead in hand from here: several moves can come before React draws again.
  const held = useRef<{ id: number; at: Pt; pointer: number } | null>(null);
  const setDrag = (d: { id: number; at: Pt; pointer: number } | null) => {
    held.current = d;
    setDragState(d);
  };
  const [shown, setShown] = useState(false);
  const misses = useRef(0);
  const asked = useRef(false);
  const svg = useRef<SVGSVGElement>(null);
  const done = threaded.length === pattern.length;
  const [stars, setStars] = useState<1 | 2 | 3 | null>(null);

  useSayOnOpen(first.speech);

  const tell = (l: GuideLine) => {
    setLine(l);
    speak(l.speech);
  };
  const want = pattern[threaded.length];

  const toBoard = (e: PointerEvent): Pt | null => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: q.x, y: q.y };
  };

  const grab = (e: PointerEvent<SVGGElement>, id: number) => {
    if (done || held.current) return;
    const at = toBoard(e);
    if (!at) return;
    try {
      svg.current?.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks: the bead still follows while it stays over the board.
    }
    setDrag({ id, at, pointer: e.pointerId });
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = held.current;
    if (!d || d.pointer !== e.pointerId) return;
    const at = toBoard(e);
    if (at) setDrag({ ...d, at });
  };

  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    const d = held.current;
    if (!d || d.pointer !== e.pointerId) return;
    const b = tray[d.id];
    const at = d.at;
    setDrag(null);
    if (!onTip(at, target)) {
      // Let go anywhere but the tray: a gentle "bit closer"; dropped back in the tray, nothing is said.
      if (at.y < TRAY.y) {
        misses.current += 1;
        buzz(20);
        tell(say('Egy kicsit pontosabban: a tű hegyére!', 'Hoppá, ez mellé ment. Vidd egészen a tű hegyéhez, a karikába, és ott engedd el!', 'think', 'oops'));
      }
      return;
    }
    if (b.color !== want) {
      misses.current += 1;
      buzz(30);
      tell(say(`Most ${BEAD_COLORS[want].name} jön. Nézd a mintát!`, `Hoppá, ez ${BEAD_COLORS[b.color].name}. A mintán most ${article(BEAD_COLORS[want].name)} ${BEAD_COLORS[want].name} gyöngy jön.`, 'think', 'oops'));
      return;
    }
    const next = [...threaded, b.id];
    setThreaded(next);
    setShown(false);
    if (next.length < pattern.length) {
      chime();
      const c = BEAD_COLORS[pattern[next.length]].name;
      tell(say(`Szép! Most ${c} jön.`, `Szép! A következő ${c}.`, 'smile', 'good'));
      return;
    }
    fanfare();
    buzz(40);
    const s = beadStars(misses.current);
    setStars(s);
    win(asked.current || misses.current > HELP_AFTER);
    tell(
      s === 3
        ? say('Csodás! Egyetlen gyöngy sem gurult el.', 'Csodás gyöngysor! Egyetlen gyöngy sem gurult vissza. Nagyon ügyes az ujjad!', 'cheer', 'good')
        : say('Kész a gyöngysor! Ügyes vagy!', 'Kész a gyöngysor! Ügyes vagy, szépen felfűzted.', 'cheer', 'good')
    );
  };

  const left = tray.filter((b) => !threaded.includes(b.id));

  return (
    <GameShell game="beads" className="screen--studio screen--beads" title="Gyöngyfűzés" meter={meter} justSolved={done && !step?.helped} onBack={onBack} onReplay={() => tell(line)}>
      <PottySays line={line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card studio-card--table">
            <svg ref={svg} className="studio-board" viewBox={`0 0 ${BOARD_W} ${BOARD_H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} role="img" aria-label={`Gyöngyfűzés: ${pattern.length} gyöngy`}>
              {/* the pattern card */}
              <g className="beads__card" aria-hidden="true">
                <rect x={BOARD_W / 2 - pattern.length * 30 - 20} y="20" width={pattern.length * 60 + 40} height="84" rx="18" />
                {pattern.map((c, i) => (
                  <g key={i} className={i < threaded.length ? 'is-done' : i === threaded.length ? 'is-now' : ''}>
                    <Bead color={c} r={22} at={{ x: BOARD_W / 2 - pattern.length * 30 + 30 + i * 60, y: 62 }} />
                  </g>
                ))}
              </g>
              {/* the needle and string */}
              <path d={`M${NEEDLE.x} ${NEEDLE.y} H${STRING_END}`} className="beads__string" />
              <circle cx={STRING_END} cy={NEEDLE.y} r="9" className="beads__knot" />
              <path d={`M${NEEDLE.x - 80} ${NEEDLE.y} L${NEEDLE.x} ${NEEDLE.y}`} className="beads__needle" />
              <ellipse cx={NEEDLE.x - 64} cy={NEEDLE.y} rx="9" ry="4" className="beads__eye" />
              {!done && <circle cx={NEEDLE.x} cy={NEEDLE.y} r={target} className={`beads__target${drag ? ' is-active' : ''}`} />}
              {threaded.map((id, i) => (
                <Bead key={id} color={tray[id].color} r={bead} at={threadedAt(i, bead)} className="is-threaded" />
              ))}
              {/* the tray */}
              <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx="30" className="beads__tray" />
              {left.map((b) => {
                const moving = drag?.id === b.id;
                const hint = shown && b.color === want && !moving;
                return (
                  <g key={b.id} onPointerDown={(e) => grab(e, b.id)} className={`beads__grip${hint ? ' is-hint' : ''}`} role="button" aria-label={`${BEAD_COLORS[b.color].name} gyöngy`}>
                    {hint && <circle cx={b.home.x} cy={b.home.y} r={bead + 14} className="beads__hint" />}
                    <circle cx={moving ? drag.at.x : b.home.x} cy={moving ? drag.at.y : b.home.y} r={Math.max(bead, 34)} fill="transparent" />
                    <Bead color={b.color} r={bead} at={moving ? drag.at : b.home} className={moving ? 'is-moving' : ''} />
                  </g>
                );
              })}
            </svg>
            {stars && <Stars n={stars} />}
          </div>
        </FitBox>
      </div>
      {!done && (
        <PeekButton
          label="Mutasd, melyik jön!"
          onClick={() => {
            asked.current = true;
            setShown(true);
            tell(say(`Ez a ${BEAD_COLORS[want].name} jön!`, `A ${BEAD_COLORS[want].name} gyöngy jön. Megmutatom, melyik az.`));
          }}
        />
      )}
      <NextButton show={done} onNext={goNext} />
    </GameShell>
  );
}
