import { useState } from 'react';
import { FitBox } from '../../../components/FitBox';
import { GameShell } from '../../../components/GameShell';
import { useLadderRound } from '../../../components/ladderRound';
import { PeekButton } from '../../../components/PeekButton';
import { useProgress } from '../../../state/progress';
import { INK, PAINTS } from '../art';
import { buildMaze, mazeJudge } from '../games/maze';
import { BOARD_H, BOARD_W } from '../games/road';
import { TIPS, say } from '../games/words';
import { Board, DemoDot, InkLine, NextButton, PottySays, StartDot, Stars, WayBack, useDrawing } from './kit';

const FIRST = say('Húzz vonalat a festékes bödönig! Ne menj át a falon.', 'Keresd meg az utat a festékes bödönhöz! Kezdd a zöld pöttynél, és húzz egy vonalat a folyosókon. A falon nem lehet átmenni.');

/** Útvesztő: draw one line through the maze, from the green start to the paint pot. */
export function Maze({ onBack }: { onBack: () => void }) {
  const { progress } = useProgress();
  const { level, step, win, meter, goNext } = useLadderRound('maze');
  const [round] = useState(() => buildMaze(level, progress.games.maze.round));
  // A turn into a dead end is a try, not a slip: only a line through a wall counts as outside (see mazeJudge).
  const [judge] = useState(() => mazeJudge(round));
  const { pts, half, walls, cell, x0, y0, cols, rows } = round;
  const paint = PAINTS[progress.games.maze.round % PAINTS.length];
  const d = useDrawing({
    pts,
    half,
    where: 'az úton',
    back: 'oda, ahol letértél',
    start: 'a zöld pöttynél',
    first: FIRST,
    demoFirst: false,
    judge,
    tip: TIPS.maze,
    onDone: ({ helped }) => {
      win(helped);
    }
  });
  const end = pts[pts.length - 1];
  const pot = Math.min(cell * 0.62, 70);
  const wall = Math.max(6, Math.round(cell * 0.1));

  return (
    <GameShell game="maze" className="screen--studio screen--maze" title="Útvesztő" meter={meter} justSolved={d.done && !step?.helped} onBack={onBack} onReplay={() => d.tell(d.line)}>
      <PottySays line={d.line} />
      <div className="studio-play">
        <FitBox className="studio-fit" width={BOARD_W} height={BOARD_H} always>
          <div className="studio-card">
            <Board drawing={d} label={`Útvesztő: ${cols} × ${rows} mező`}>
              <rect x={x0} y={y0} width={cols * cell} height={rows * cell} className="maze__floor" />
              <g transform={`translate(${end.x - pot / 2} ${end.y - pot / 2})`} className={d.done ? 'maze__pot is-home' : 'maze__pot'}>
                <svg width={pot} height={pot} viewBox="0 0 60 60" overflow="visible">
                  <path d="M10 22 H50 L46 54 H14 Z" fill="#E9EEF4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
                  <ellipse cx="30" cy="22" rx="20" ry="6" fill={paint} stroke={INK} strokeWidth="3" />
                  <path d="M44 24 C46 30 44 34 42 36" stroke={paint} strokeWidth="5" strokeLinecap="round" fill="none" />
                </svg>
              </g>
              <InkLine ink={d.ink} color={paint === PAINTS[1] ? '#E5484D' : paint} width={Math.max(8, Math.round(half * 0.45))} />
              <g className="maze__walls" strokeWidth={wall}>
                {walls.map(([a, b], i) => (
                  <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                ))}
              </g>
              <WayBack drawing={d} pts={pts} />
              <StartDot drawing={d} pts={pts} />
              <DemoDot drawing={d} pts={pts} />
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
