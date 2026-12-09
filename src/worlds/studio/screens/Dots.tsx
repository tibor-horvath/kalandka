import { useEffect, useRef, useState } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { numberCount } from '../../../lib/numbers';
import { chime } from '../../../lib/sound';
import { useProgress } from '../../../state/progress';
import { buildDots, dotsReached } from '../games/dots';
import { BOARD_H, BOARD_W } from '../games/road';
import { pathData, starsFor } from '../games/track';
import { doneLine, say } from '../games/words';
import { Board, DemoDot, InkLine, NextButton, PottySays, Stars, WayBack, useDrawing } from './kit';

/** Pontról pontra: draw from dot to dot in number order, and back to the first, until a picture appears. */
export function Dots({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('dots');
  const [round] = useState(() => buildDots(level, progress.games.dots.round));
  const { pts, half, dots, marks, picture, dot } = round;
  const n = dots.length;
  const d = useDrawing({
    pts,
    half,
    where: 'a pontok között',
    back: 'a pontok közé',
    start: 'az egyesnél',
    first: say(`Kösd össze a pontokat 1-től ${n}-ig, és vissza az 1-eshez!`, `Kösd össze a pontokat sorban, egytől ${numberCount(n)}ig, aztán vissza az egyeshez. Mi lesz belőle?`),
    demoFirst: false,
    onDone: ({ helped, acc }) => {
      win(helped);
      const base = doneLine(starsFor(acc), 'a pontok között');
      return say(`${picture.name}! ${base.text}`, `${picture.name}! ${base.speech}`, base.mood, base.tone);
    }
  });
  // Every dot reached chimes once; the last line goes back to dot 1, which then counts as reached again.
  const reached = Math.min(n, dotsReached(marks, d.idx));
  const heard = useRef(1);
  useEffect(() => {
    if (reached > heard.current) {
      heard.current = reached;
      chime();
    }
  }, [reached]);
  const next = d.done ? -1 : reached % n;
  const outline = pathData([...dots, dots[0]]) + 'Z';

  return (
    <GameShell game="dots" className="screen--studio screen--dots" title="Pontról pontra" meter={meter} justSolved={d.done && !step?.helped} onBack={onBack} onReplay={() => d.tell(d.line)}>
      <PottySays line={d.line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card">
            <Board drawing={d} label={d.done ? `${picture.name}, ${n} pontból` : `Pontról pontra: ${n} pont`}>
              {d.done && <path d={outline} fill={picture.fill} className="dots__fill" />}
              {!d.done && <path d={pathData(pts)} className="dots__lane" strokeWidth={half * 2} />}
              <InkLine ink={d.ink} color="#7A4FB5" width={9} />
              <WayBack drawing={d} pts={pts} />
              <DemoDot drawing={d} pts={pts} />
              {dots.map((q, i) => (
                <g key={i} transform={`translate(${q.x} ${q.y})`} className={`dots__dot${i < reached && !d.done ? ' is-done' : ''}${i === next ? ' is-next' : ''}`}>
                  {i === next && <circle r={dot + 10} className="dots__ring" />}
                  <circle r={dot} />
                  <text y={dot * 0.36} fontSize={dot * 1.05}>
                    {i + 1}
                  </text>
                </g>
              ))}
            </Board>
            {d.result && <Stars n={d.result.stars} />}
          </div>
        </FitBox>
      </div>
      {!d.done && <PeekButton label="Mutasd, merre megy!" onClick={d.showWay} />}
      <NextButton show={d.done} onNext={goNext} />
    </GameShell>
  );
}
