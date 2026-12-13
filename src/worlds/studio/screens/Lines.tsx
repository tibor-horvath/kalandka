import { useState } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { useProgress } from '../../../state/progress';
import { PAINTS } from '../art';
import { LINE_NAMES, LINE_STORY, buildLines } from '../games/lines';
import { BOARD_H, BOARD_W } from '../games/road';
import { pathData } from '../games/track';
import { TIPS, say } from '../games/words';
import { Board, DemoDot, InkLine, NextButton, PottySays, StartDot, Stars, WayBack, useDrawing } from './kit';

const LINE_PAINTS = PAINTS.slice(0, 6).filter((c) => c !== '#FFC93C');

/** Vonalvarázs: paint the strokes that come before writing along a dotted guide line. */
export function Lines({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('lines');
  const [round] = useState(() => buildLines(level, progress.games.lines.round));
  const { pts, half, kind } = round;
  // Every paint but the yellow, which would barely show on the pale lane.
  const color = LINE_PAINTS[progress.games.lines.round % LINE_PAINTS.length];
  const story = LINE_STORY[kind];
  const d = useDrawing({
    pts,
    half,
    where: 'a vonalon',
    back: 'a vonalra',
    start: 'a zöld pöttynél',
    first: say(story, `${story} Kezdd a zöld pöttynél, és fesd végig a pöttyös vonalat.`),
    demoFirst: level <= 1,
    tip: TIPS.lines,
    onDone: ({ helped }) => {
      win(helped);
    }
  });
  const line = pathData(pts);
  const end = pts[pts.length - 1];

  return (
    <GameShell game="lines" className="screen--studio screen--lines" title="Vonalvarázs" meter={meter} justSolved={d.done && !step?.helped} onBack={onBack} onReplay={() => d.tell(d.line)}>
      <PottySays line={d.line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card">
            <Board drawing={d} label={`Vonalvarázs: ${LINE_NAMES[kind]}`}>
              <path d={line} className="lines__lane" strokeWidth={half * 2} />
              <path d={line} className="lines__dots" />
              {!d.done && <circle cx={end.x} cy={end.y} r="14" className="lines__end" />}
              <InkLine ink={d.ink} color={color} width={14} />
              <WayBack drawing={d} pts={pts} />
              <StartDot drawing={d} pts={pts} />
              <DemoDot drawing={d} pts={pts} />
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
