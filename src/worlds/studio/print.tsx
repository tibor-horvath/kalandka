import { ladderOf } from '../../state/ladder';
import { ANSWER, At, FAINT, FONT, INK, LINE, PhotoMarks, Pic, roundOf, spec } from '../../print/sheet';
import { pickGrid } from '../garden/printKit';
import { BEADS_LEVELS, BEAD_COLORS, buildBeads, type BeadColor, type BeadsRound } from './games/beads';
import { CUT_LEVELS, CUT_SHAPES, PAPER, buildCut, type CutRound } from './games/cut';
import { DOTS_LEVELS, buildDots, type DotsRound } from './games/dots';
import { LINES_LEVELS, LINE_NAMES, buildLines, type LinesRound } from './games/lines';
import { BOARD_H, BOARD_W, ROAD_LEVELS, buildRoad, type RoadRound } from './games/road';
import { heading, pathData, type Pt } from './games/track';

// The Festőműhely on paper: real pencil, real scissors. Every sheet is the game's own task at the size the band has
// in the app, so the line has the same room to wobble: a road to draw along, a dotted line to trace, a line to cut,
// dots to join, and beads to copy a pattern into. Nothing needs a colour printer: the beads carry a mark as well as
// a colour. The sheets suit a pencil held the writing way; a thick crayon is fine on the easy levels.

const ROAD_GREY = '#E4E9EE';
const ROAD_EDGE = '#8FA3B8';
const START = '#2F7D32';

/** The green start: a big dot with a ring, where the pencil goes down. */
function StartMark({ at }: { at: Pt }) {
  return (
    <g>
      <circle cx={at.x} cy={at.y} r="26" fill="none" stroke={START} strokeWidth="5" />
      <circle cx={at.x} cy={at.y} r="12" fill={START} />
    </g>
  );
}

/** A small arrow a little way in from the start, pointing the way the line sets off. */
function SetOff({ pts }: { pts: Pt[] }) {
  const i = Math.min(14, pts.length - 2);
  return (
    <At x={pts[i].x} y={pts[i].y} r={heading(pts, i)}>
      <path d="M-10 -14 L8 0 L-10 14" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </At>
  );
}

/** A box around a task: where it ends on the page, and where to cut it off for Ollócska. */
function Frame({ dashed = false }: { dashed?: boolean }) {
  return <rect x="4" y="4" width={BOARD_W - 8} height={BOARD_H - 8} rx="24" fill="#FFFFFF" stroke={dashed ? INK : LINE} strokeWidth={dashed ? 3 : 4} strokeDasharray={dashed ? '14 10' : undefined} />;
}

// ---------- Kanyargós út ----------

export const roadSheet = spec<RoadRound>({
  id: 'road',
  rev: 1,
  levels: ROAD_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'road').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Húzz egy vonalat a zöld ponttól a zászlóig! Maradj végig az úton!',
  tip: (level) =>
    level === 0
      ? 'Az út széles: elég, ha a ceruza az út két széle között halad. Lassan, egy vonallal, a ceruzát nem felemelve.'
      : level === ROAD_LEVELS.length - 1
        ? 'A szerpentin kanyarjainál érdemes lassítani. A papírt nem kell forgatni: a kéz kövesse az utat.'
        : 'Lassan haladjon, ne gyorsan: a kanyarokban lassítson. Ha kilóg, nem baj, menjen tovább az úton.',
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildRoad(req.level, roundOf(req, i))),
  trace: (task) => ({ pts: task.pts, half: task.half, w: BOARD_W, h: BOARD_H }),
  Task: ({ task, answers }) => {
    const d = pathData(task.pts);
    const end = task.pts[task.pts.length - 1];
    return (
      <Pic w={BOARD_W} h={BOARD_H}>
        <Frame />
        <PhotoMarks w={BOARD_W} h={BOARD_H} />
        <path d={d} fill="none" stroke={ROAD_EDGE} strokeWidth={task.half * 2 + 6} strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={ROAD_GREY} strokeWidth={task.half * 2 - 4} strokeLinecap="round" strokeLinejoin="round" />
        <At x={end.x} y={end.y}>
          <path d="M0 0 V-72" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M0 -72 L44 -60 L0 -48 Z" fill="#D9485F" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        </At>
        <StartMark at={task.pts[0]} />
        {answers && <path d={d} fill="none" stroke={ANSWER} strokeWidth="6" strokeLinecap="round" strokeDasharray="2 12" />}
      </Pic>
    );
  }
});

// ---------- Vonalvarázs ----------

export const linesSheet = spec<LinesRound>({
  id: 'lines',
  rev: 1,
  levels: LINES_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'lines').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: (level) => (level === LINES_LEVELS.length - 1 ? 'Rajzold végig a pöttyös vonalat a zöld ponttól! A csigát kívülről kezdd!' : 'Rajzold végig a pöttyös vonalat a zöld ponttól, egy vonallal!'),
  tip: (level) =>
    level === 0
      ? 'Ezek az írás előtti alapvonalak. A ceruzát úgy fogja, mint íráskor: három ujjal, lazán. Balról jobbra, fentről lefelé haladjon.'
      : level === 3
        ? 'A hurkoknál a vonal felfelé indul, fent visszakanyarodik, és lefelé zár: mint a kézírás l betűje. Előbb rajzolja le ujjal a levegőbe!'
        : 'Ne siessen: a pöttyöket kövesse, a halvány sáv mutatja, meddig lóghat ki. A ceruzát csak a végén emelje fel.',
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildLines(req.level, roundOf(req, i))),
  trace: (task) => ({ pts: task.pts, half: task.half, w: BOARD_W, h: BOARD_H }),
  Task: ({ task, answers }) => {
    const d = pathData(task.pts);
    const end = task.pts[task.pts.length - 1];
    return (
      <Pic w={BOARD_W} h={BOARD_H}>
        <Frame />
        <PhotoMarks w={BOARD_W} h={BOARD_H} />
        <path d={d} fill="none" stroke="#EEF3F7" strokeWidth={task.half * 2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={answers ? ANSWER : '#6F9FC6'} strokeWidth="9" strokeLinecap="round" strokeDasharray="0.1 18" />
        <circle cx={end.x} cy={end.y} r="11" fill="none" stroke={INK} strokeWidth="4" />
        <StartMark at={task.pts[0]} />
        <SetOff pts={task.pts} />
        <text x="30" y={BOARD_H - 26} fontFamily={FONT} fontSize="26" fontWeight="800" fill={FAINT}>
          {LINE_NAMES[task.kind]}
        </text>
      </Pic>
    );
  }
});

// ---------- Ollócska ----------

/** The scissors' handles at the cut line's start, drawn small: where the cut begins. */
function ScissorsMark({ pts }: { pts: Pt[] }) {
  const a = heading(pts, 0);
  return (
    <At x={pts[0].x} y={pts[0].y} r={a}>
      <g transform="translate(-50 0)">
        <path d="M0 -3 L40 -3 L0 4 Z M0 3 L40 3 L0 -4 Z" fill="#D5DEE6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="-18" cy="-10" rx="13" ry="9" fill="none" stroke={INK} strokeWidth="5" />
        <ellipse cx="-18" cy="10" rx="13" ry="9" fill="none" stroke={INK} strokeWidth="5" />
      </g>
    </At>
  );
}

export const cutSheet = spec<CutRound>({
  id: 'cut',
  rev: 1,
  levels: CUT_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'cut').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: (level) => (level === CUT_LEVELS.length - 1 ? 'Vágd ki a formát a szaggatott vonalon, körbe!' : 'Vágd ketté a lapot a szaggatott vonalon, az ollótól a túlsó szélig!'),
  tip: (level) =>
    `Előbb egy felnőtt vágja le a feladat dobozát a lapról a keret mentén, így a gyerek kis, kézbe illő lappal dolgozik. Gyerekollóval vágjon: a hüvelykujja felül legyen, a másik kéz forgassa a papírt${level >= 2 ? ', a kanyaroknál apró vágásokkal' : ''}. ${level === CUT_LEVELS.length - 1 ? 'A formát a vonal egy pontjától kezdve vágja körbe; a kivágott formát ki is színezheti.' : 'A végén a két fél lap szélének illeszkednie kell.'}`,
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildCut(req.level, roundOf(req, i))),
  Task: ({ task, answers }) => {
    const d = pathData(task.pts) + (task.closed ? 'Z' : '');
    return (
      <Pic w={BOARD_W} h={BOARD_H}>
        <Frame dashed />
        <rect x={PAPER.x} y={PAPER.y} width={PAPER.w} height={PAPER.h} fill="none" stroke={FAINT} strokeWidth="3" />
        <path d={d} fill="none" stroke={answers ? ANSWER : INK} strokeWidth="5" strokeDasharray="18 12" strokeLinejoin="round" />
        <ScissorsMark pts={task.pts} />
        {task.closed && (
          <text x={PAPER.x + 20} y={PAPER.y + PAPER.h - 20} fontFamily={FONT} fontSize="26" fontWeight="800" fill={FAINT}>
            {CUT_SHAPES[task.kind]}
          </text>
        )}
      </Pic>
    );
  }
});

// ---------- Pontról pontra ----------

export const dotsSheet = spec<DotsRound>({
  id: 'dots',
  rev: 1,
  levels: DOTS_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'dots').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Kösd össze a pontokat sorban, az 1-estől, egyenes vonalakkal! A végén vissza az 1-eshez. Mi lett belőle?',
  tip: (level) =>
    level <= 1
      ? 'Mondja hangosan a számokat, amíg keresi a következőt. A vonal egyik pöttytől a másikig egyenesen menjen; vonalzó nem kell.'
      : 'A számokat 20-ig ismerni kell hozzá: ha elakad, számoljanak együtt az 1-estől. A kész képet ki is színezheti, a vonalakon belül maradva.',
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildDots(req.level, roundOf(req, i))),
  trace: (task) => ({ pts: [...task.dots, task.dots[0]], half: task.half, w: BOARD_W, h: BOARD_H }),
  Task: ({ task, answers }) => (
    <Pic w={BOARD_W} h={BOARD_H}>
      <Frame />
      <PhotoMarks w={BOARD_W} h={BOARD_H} />
      {answers && <path d={pathData([...task.dots, task.dots[0]])} fill="none" stroke={ANSWER} strokeWidth="5" strokeLinejoin="round" />}
      {task.dots.map((q, i) => {
        // The number stands outside the picture, away from its middle, so the lines never cross it.
        const cx = BOARD_W / 2;
        const cy = BOARD_H / 2;
        const len = Math.hypot(q.x - cx, q.y - cy) || 1;
        const off = task.dot * 0.5 + 22;
        return (
          <g key={i}>
            <circle cx={q.x} cy={q.y} r={i === 0 ? 11 : 8} fill={i === 0 ? START : INK} />
            <text x={q.x + ((q.x - cx) / len) * off} y={q.y + ((q.y - cy) / len) * off + 9} textAnchor="middle" fontFamily={FONT} fontSize="28" fontWeight="800" fill={INK}>
              {i + 1}
            </text>
          </g>
        );
      })}
      {answers && (
        <text x="30" y={BOARD_H - 26} fontFamily={FONT} fontSize="28" fontWeight="800" fill={ANSWER}>
          {task.picture.name}
        </text>
      )}
    </Pic>
  )
});

// ---------- Gyöngyfűzés ----------

/** Each bead colour's mark, so the pattern reads on a black-and-white printer too; the marks are pre-writing strokes. */
const MARKS: Record<BeadColor, (r: number) => string> = {
  red: (r) => `M${-r * 0.12} 0 a${r * 0.12} ${r * 0.12} 0 1 0 ${r * 0.24} 0 a${r * 0.12} ${r * 0.12} 0 1 0 ${-r * 0.24} 0`,
  yellow: (r) => `M${-r * 0.5} 0 H${r * 0.5}`,
  blue: (r) => `M0 ${-r * 0.5} V${r * 0.5}`,
  green: (r) => `M${-r * 0.45} 0 H${r * 0.45} M0 ${-r * 0.45} V${r * 0.45}`,
  pink: (r) => `M${-r * 0.32} 0 a${r * 0.32} ${r * 0.32} 0 1 0 ${r * 0.64} 0 a${r * 0.32} ${r * 0.32} 0 1 0 ${-r * 0.64} 0`,
  purple: (r) => `M${-r * 0.4} ${-r * 0.4} L${r * 0.4} ${r * 0.4} M${r * 0.4} ${-r * 0.4} L${-r * 0.4} ${r * 0.4}`
};

function PaperBead({ x, y, r, color }: { x: number; y: number; r: number; color: BeadColor | null }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={color ? BEAD_COLORS[color].fill : '#FFFFFF'} stroke={INK} strokeWidth="4" />
      {color && <path d={MARKS[color](r)} fill="none" stroke={INK} strokeWidth={Math.max(4, r * 0.14)} strokeLinecap="round" />}
    </g>
  );
}

export const beadsSheet = spec<BeadsRound>({
  id: 'beads',
  rev: 1,
  levels: BEADS_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'beads').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Fent a minta. Lent a zsinóron üresek a gyöngyök: rajzold bele mindegyikbe sorban a minta jelét, és színezd ki ugyanolyanra!',
  tip: (level) =>
    `A jel (pötty, vonal, kereszt) a színes nyomtató nélkül is mutatja a mintát. A gyöngyön belül maradjon a ceruza${level >= 2 ? ': a kis gyöngyöknél lassan, a ceruza hegyével' : ''}. Utána igazi gyöngyöt vagy tésztát is fűzhettek cipőfűzőre ugyanígy.`,
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildBeads(req.level, roundOf(req, i))),
  Task: ({ task, answers }) => {
    const n = task.pattern.length;
    const r = Math.min(task.bead * 1.15, (BOARD_W - 220) / n / 2 - 6);
    const gap = (BOARD_W - 200) / n;
    const x0 = 100 + gap / 2;
    return (
      <Pic w={BOARD_W} h={BOARD_H}>
        <Frame />
        <rect x="70" y="40" width={BOARD_W - 140} height={r * 2 + 50} rx="22" fill="#F4F8FB" stroke={LINE} strokeWidth="4" />
        {task.pattern.map((c, i) => (
          <PaperBead key={`p${i}`} x={x0 + i * gap} y={65 + r} r={r} color={c} />
        ))}
        <path d={`M60 ${BOARD_H - 150} H${BOARD_W - 50}`} stroke="#A0693D" strokeWidth="6" strokeLinecap="round" />
        <circle cx={BOARD_W - 50} cy={BOARD_H - 150} r="12" fill="#A0693D" />
        {task.pattern.map((c, i) => (
          <PaperBead key={`s${i}`} x={x0 + i * gap} y={BOARD_H - 150} r={r} color={answers ? c : null} />
        ))}
      </Pic>
    );
  }
});

export const STUDIO_SHEETS = [roadSheet, linesSheet, cutSheet, dotsSheet, beadsSheet];
