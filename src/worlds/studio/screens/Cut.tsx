import { useState } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { useProgress } from '../../../state/progress';
import { PAINTS, Scissors } from '../art';
import { CUT_SHAPES, PAPER, buildCut, halves } from '../games/cut';
import { BOARD_H, BOARD_W } from '../games/road';
import { heading, pathData } from '../games/track';
import { TIPS, say } from '../games/words';
import { Board, DemoDot, InkLine, NextButton, PottySays, Stars, WayBack, useDrawing } from './kit';

const SHEETS = ['#FFF1C4', '#DDF0FA', '#F7D9DE', '#DFF3DC', '#ECE7FB'];

/** Ollócska: lead the scissors along the dashed line until the paper falls in two, or a shape comes out. */
export function Cut({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('cut');
  const [round] = useState(() => buildCut(level, progress.games.cut.round));
  const { pts, half, closed, kind } = round;
  const sheet = SHEETS[progress.games.cut.round % SHEETS.length];
  const shape = CUT_SHAPES[kind];
  const d = useDrawing({
    pts,
    half,
    where: 'a vonalon',
    back: 'a vonalra',
    start: 'az ollónál',
    first: closed
      ? say(`Vágjunk ki egy ${shape}! Vezesd körbe az ollót.`, `Vágjunk ki egy ${shape}! Tedd az ujjad vagy a tollad az ollóra, és vezesd körbe a szaggatott vonalon, lassan.`)
      : say('Vágd ketté a papírt a szaggatott vonalon!', 'Tedd az ujjad vagy a tollad az ollóra, és vezesd végig a szaggatott vonalon, lassan, ahogy igazi ollóval vágnánk.'),
    demoFirst: level === 0,
    tip: TIPS.cut,
    onDone: ({ helped }) => {
      win(helped);
    }
  });

  const at = pts[d.done ? pts.length - 1 : Math.min(d.idx, pts.length - 1)];
  const angle = heading(pts, d.idx);
  const rect = `M${PAPER.x} ${PAPER.y} h${PAPER.w} v${PAPER.h} h${-PAPER.w} Z`;
  const [top, bottom] = halves(pts);
  const outline = pathData(pts) + (closed ? 'Z' : '');

  return (
    <GameShell game="cut" className="screen--studio screen--cut" title="Ollócska" meter={meter} justSolved={d.done && !step?.helped} onBack={onBack} onReplay={() => d.tell(d.line)}>
      <PottySays line={d.line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card studio-card--table">
            <Board drawing={d} label={closed ? `Ollócska: vágj ki egy ${shape}` : 'Ollócska: vágd ketté a papírt'}>
              {!d.done ? (
                <path d={rect} fill={sheet} className="cut__paper" />
              ) : closed ? (
                <>
                  <path d={`${rect} ${outline}`} fill={sheet} fillRule="evenodd" className="cut__paper" />
                  <path d={outline} fill={PAINTS[progress.games.cut.round % PAINTS.length]} className="cut__piece cut__piece--out" />
                </>
              ) : (
                <>
                  <path d={pathData(top) + 'Z'} fill={sheet} className="cut__paper cut__half cut__half--top" />
                  <path d={pathData(bottom) + 'Z'} fill={sheet} className="cut__paper cut__half cut__half--bottom" />
                </>
              )}
              {!d.done && (
                <>
                  <path d={outline} className="cut__lane" strokeWidth={half * 2} />
                  <path d={outline} className="cut__line" />
                  <path d={pathData(pts.slice(0, d.idx + 1))} className="cut__slit" />
                </>
              )}
              {!d.done && <InkLine ink={d.ink} color="#5E7184" width={5} />}
              <WayBack drawing={d} pts={pts} />
              <DemoDot drawing={d} pts={pts} />
              {!d.done && (
                <g transform={`translate(${at.x} ${at.y}) rotate(${angle})`} className="cut__scissors">
                  <g transform="translate(-44 0)">
                    <Scissors open={d.idx % 12 < 6} />
                  </g>
                </g>
              )}
            </Board>
            {d.result && <Stars n={d.result.stars} />}
          </div>
        </FitBox>
      </div>
      {!d.done && <PeekButton label="Mutasd, merre vágjak!" onClick={d.showWay} />}
      <NextButton show={d.done} onNext={goNext} />
    </GameShell>
  );
}
