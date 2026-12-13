import { useState } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { useProgress } from '../../../state/progress';
import { Car, RED } from '../art';
import { BOARD_H, BOARD_W, buildRoad } from '../games/road';
import { heading, pathData } from '../games/track';
import { TIPS, say } from '../games/words';
import { Board, DemoDot, InkLine, NextButton, PottySays, StartDot, Stars, WayBack, useDrawing } from './kit';

const FIRST = say('Vezesd az autót a zászlóig! Maradj az úton.', 'Tedd az ujjad vagy a tollad az autóra, és vezesd végig az úton a zászlóig. Vigyázz, maradj az úton!');

/** Kanyargós út: lead Pötty's car along the winding road to the flag. */
export function Road({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('road');
  const [round] = useState(() => buildRoad(level, progress.games.road.round));
  const { pts, half } = round;
  const d = useDrawing({
    pts,
    half,
    where: 'az úton',
    back: 'az útra',
    start: 'az autónál',
    first: FIRST,
    demoFirst: level === 0,
    tip: TIPS.road,
    onDone: ({ helped }) => {
      win(helped);
    }
  });

  const last = d.ink.at(-1)?.at(-1);
  // The car is where the pen is, grass included; the way back shows where the road goes on.
  const car = d.done ? pts[pts.length - 1] : (d.finger ?? last ?? pts[d.idx]);
  const angle = heading(pts, d.idx);
  const left = Math.cos((angle * Math.PI) / 180) < 0;
  const road = pathData(pts);
  const end = pts[pts.length - 1];

  return (
    <GameShell game="road" className="screen--studio screen--road" title="Kanyargós út" meter={meter} justSolved={d.done && !step?.helped} onBack={onBack} onReplay={() => d.tell(d.line)}>
      <PottySays line={d.line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card studio-card--grass">
            <Board drawing={d} label="Kanyargós út az autótól a zászlóig">
              <path d={road} className="road__edge" strokeWidth={half * 2 + 12} />
              <path d={road} className="road__asphalt" strokeWidth={half * 2} />
              <path d={road} className="road__middle" />
              <g transform={`translate(${end.x} ${end.y})`} className="road__flag">
                <path d="M0 0 V-70" />
                <path d="M0 -70 L40 -58 L0 -46 Z" fill={RED} />
              </g>
              <InkLine ink={d.ink} color="#E5484D" width={9} />
              <WayBack drawing={d} pts={pts} />
              <StartDot drawing={d} pts={pts} />
              <DemoDot drawing={d} pts={pts} />
              <g transform={`translate(${car.x} ${car.y}) rotate(${left ? angle - 180 : angle}) scale(${left ? -0.62 : 0.62} 0.62)`} className={`road__car${d.done ? ' is-home' : ''}`}>
                <Car />
              </g>
            </Board>
            {d.result && <Stars n={d.result.stars} />}
          </div>
        </FitBox>
      </div>
      {!d.done && <PeekButton label="Mutasd az utat!" onClick={d.showWay} />}
      <NextButton show={d.done} onNext={goNext} />
    </GameShell>
  );
}
