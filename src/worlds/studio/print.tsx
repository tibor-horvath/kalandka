import { ladderOf } from '../../state/ladder';
import { ANSWER, At, FAINT, FONT, INK, LINE, PhotoMarks, Pic, roundOf, spec } from '../../print/sheet';
import { pickGrid } from '../garden/printKit';
import { COLOUR_LEVELS, PIC_X, buildColour, type ColourRound } from './games/colour';
import { COPY_LEVELS, buildCopy, type CopyRound } from './games/copy';
import { CUT_LEVELS, CUT_SHAPES, PAPER, buildCut, type CutRound } from './games/cut';
import { DOTS_LEVELS, buildDots, dotLabel, pictureParts, type DotsRound } from './games/dots';
import { LINES_LEVELS, LINE_NAMES, buildLines, type LinesRound } from './games/lines';
import { MAZE_LEVELS, buildMaze, type MazeRound } from './games/maze';
import { BOARD_H, BOARD_W, ROAD_LEVELS, buildRoad, type RoadRound } from './games/road';
import { heading, pathData, type Pt } from './games/track';

// The Festőműhely on paper: real pencil, real scissors. Every sheet is the game's own task at the size the band has
// in the app, so the line has the same room to wobble: a road to draw along, a dotted line to trace, a line to cut,
// dots to join, a shape to copy into an empty box, a maze to find the way through and a picture to colour. Nothing needs a
// colour printer. The sheets suit a pencil held the writing way; a thick crayon is fine on the easy levels.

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
  rev: 2,
  levels: ROAD_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'road').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Húzz egy vonalat a zöld ponttól a zászlóig! Maradj végig az úton!',
  tip: (level) =>
    level === 0
      ? 'Az út széles: elég, ha a ceruza az út két széle között halad. Lassan, egy vonallal, a ceruzát nem felemelve.'
      : ROAD_LEVELS[level].hairpins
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
  rev: 2,
  levels: LINES_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'lines').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: (level) => (LINES_LEVELS[level].kinds.includes('spiral') ? 'Rajzold végig a pöttyös vonalat a zöld ponttól! A csigát kívülről kezdd!' : 'Rajzold végig a pöttyös vonalat a zöld ponttól, egy vonallal!'),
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
  rev: 3,
  levels: DOTS_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'dots').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: (level) =>
    DOTS_LEVELS[level].labels === 'letters'
      ? 'Kösd össze a pontokat ábécé sorrendben, az A-tól, egyenes vonalakkal! A végén vissza az A-hoz. Mi lett belőle?'
      : DOTS_LEVELS[level].labels === 'twos'
        ? 'Kösd össze a pontokat kettesével számolva, a 2-estől, egyenes vonalakkal! A végén vissza a 2-eshez. Mi lett belőle?'
        : 'Kösd össze a pontokat sorban, az 1-estől, egyenes vonalakkal! A végén vissza az 1-eshez. Mi lett belőle?',
  tip: (level) =>
    DOTS_LEVELS[level].labels === 'twos'
      ? 'Kettesével kell számolni hozzá, 30-ig: ha elakad, mondják együtt hangosan: kettő, négy, hat…'
      : DOTS_LEVELS[level].labels === 'letters'
        ? 'Az ábécé sorrendje kell hozzá (ékezetes és kettős betűk nélkül): ha elakad, mondják együtt hangosan az A-tól.'
        : level <= 1
          ? 'Mondja hangosan a számokat, amíg keresi a következőt. A vonal egyik pöttytől a másikig egyenesen menjen; vonalzó nem kell.'
          : 'A számokat 20-ig ismerni kell hozzá: ha elakad, számoljanak együtt az 1-estől. A kész képet ki is színezheti, a vonalakon belül maradva.',
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildDots(req.level, roundOf(req, i))),
  // A two-part picture's pencil lifts between its parts: the photo check follows one line only, so it is not read.
  trace: (task) => (task.parts.length > 1 ? null : { pts: [...task.dots, task.dots[0]], half: task.half, w: BOARD_W, h: BOARD_H }),
  Task: ({ task, answers }) => (
    <Pic w={BOARD_W} h={BOARD_H}>
      <Frame />
      <PhotoMarks w={BOARD_W} h={BOARD_H} />
      {answers &&
        pictureParts(task.picture).map((part, k) => <path key={k} d={pathData([...part, part[0]])} fill="none" stroke={ANSWER} strokeWidth="5" strokeLinejoin="round" />)}
      {task.dots.map((q, i) => {
        // The number stands outside the picture, away from its middle, so the lines never cross it.
        const cx = BOARD_W / 2;
        const cy = BOARD_H / 2;
        const len = Math.hypot(q.x - cx, q.y - cy) || 1;
        const off = task.dot * 0.5 + 22;
        // Each part's first dot is the green start.
        const start = i === 0 || i === task.parts[0];
        return (
          <g key={i}>
            <circle cx={q.x} cy={q.y} r={start ? 11 : 8} fill={start ? START : INK} />
            <text x={q.x + ((q.x - cx) / len) * off} y={q.y + ((q.y - cy) / len) * off + 9} textAnchor="middle" fontFamily={FONT} fontSize="28" fontWeight="800" fill={INK}>
              {dotLabel(task.labels, i)}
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

// ---------- Formamásoló ----------

/** The model's box and the empty box on a paper task, side by side; the shape's 100 × 100 box fills 3.4 of each. */
const COPY_BOX = { y: 60, size: 440, left: 50, right: BOARD_W - 50 - 440 };
const COPY_SCALE = 3.4;

function CopyStrokes({ task, x, dashed }: { task: CopyRound; x: number; dashed?: boolean }) {
  const o = (COPY_BOX.size - 100 * COPY_SCALE) / 2;
  return (
    <g transform={`translate(${x + o} ${COPY_BOX.y + o}) scale(${COPY_SCALE})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {task.shape.strokes.map((st, i) => (
        <path
          key={i}
          d={pathData(st)}
          stroke={dashed ? ANSWER : INK}
          strokeWidth={dashed ? 1.6 : 3}
          strokeDasharray={dashed ? '0.6 3.6' : undefined}
        />
      ))}
    </g>
  );
}

export const copySheet = spec<CopyRound>({
  id: 'copy',
  rev: 1,
  levels: COPY_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'copy').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Nézd meg a bal oldali formát, és rajzold le ugyanilyenre a jobb oldali üres helyre!',
  tip: (level) =>
    `Ne rajzolja át a mintát, csak nézze: a másolás a lényeg, ez készít fel legjobban az írásra. Akkorára rajzolja, mint a minta.${level >= 2 ? ' A ferde vonalaknál és a csúcsoknál érdemes megállni, és onnan indulni tovább.' : ' A kört fentről kezdje, balra indulva, ahogy íráskor.'}`,
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildCopy(req.level, roundOf(req, i))),
  Task: ({ task, answers }) => (
    <Pic w={BOARD_W} h={BOARD_H}>
      <Frame />
      <rect x={COPY_BOX.left} y={COPY_BOX.y} width={COPY_BOX.size} height={COPY_BOX.size} rx="22" fill="#F4F8FB" stroke={LINE} strokeWidth="4" />
      <CopyStrokes task={task} x={COPY_BOX.left} />
      <rect x={COPY_BOX.right} y={COPY_BOX.y} width={COPY_BOX.size} height={COPY_BOX.size} rx="22" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeDasharray="14 10" />
      {answers && <CopyStrokes task={task} x={COPY_BOX.right} dashed />}
    </Pic>
  )
});

// ---------- Útvesztő ----------

export const mazeSheet = spec<MazeRound>({
  id: 'maze',
  rev: 1,
  levels: MAZE_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'maze').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Keresd meg az utat a zöld ponttól a festékes bödönig! Húzz egy vonalat, és ne menj át a falon!',
  tip: (level) =>
    level === 0
      ? 'Előbb ujjal keresse meg az utat, és csak utána ceruzával. Ha zsákutcába ér, nem baj: visszajön, és másfelé próbálja.'
      : 'Érdemes előre nézni: az elágazásoknál megállni és megkeresni, merre megy tovább. A vonal maradjon a folyosó közepén, a falakat ne érintse.',
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildMaze(req.level, roundOf(req, i))),
  trace: (task) => ({ pts: task.pts, half: task.half, w: BOARD_W, h: BOARD_H }),
  Task: ({ task, answers }) => {
    const end = task.pts[task.pts.length - 1];
    const w = Math.max(5, Math.round(task.cell * 0.09));
    return (
      <Pic w={BOARD_W} h={BOARD_H}>
        <Frame />
        <PhotoMarks w={BOARD_W} h={BOARD_H} />
        {task.walls.map(([a, b], i) => (
          <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={w} strokeLinecap="round" />
        ))}
        <At x={end.x} y={end.y}>
          <path d="M-16 -8 H16 L13 18 H-13 Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="0" cy="-8" rx="16" ry="5" fill="#D9485F" stroke={INK} strokeWidth="3" />
        </At>
        <StartMark at={task.pts[0]} />
        {answers && <path d={pathData(task.pts)} fill="none" stroke={ANSWER} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 12" />}
      </Pic>
    );
  }
});

// ---------- Kifestő ----------

export const colourSheet = spec<ColourRound>({
  id: 'colour',
  rev: 1,
  levels: COLOUR_LEVELS.map((l) => l.name),
  current: (p) => ladderOf(p, 'colour').level,
  grid: (_, d) => pickGrid(d, [1, 2], [1, 3], [2, 4]),
  ask: () => 'Színezd ki a képet! Minden része kapjon színt, és a szín maradjon a vonalon belül!',
  tip: (level) =>
    `Zsírkrétával vagy színes ceruzával. Érdemes előbb a rész szélét körberajzolni lassan, a vonal mentén, aztán kitölteni a belsejét. ${level >= 3 ? 'Az apró részeknél hegyes ceruza kell, és kis, rövid mozdulatok.' : 'A színeket ő választja: nincs rossz szín.'}`,
  tasks: (req) => Array.from({ length: req.count }, (_, i) => buildColour(req.level, roundOf(req, i))),
  Task: ({ task }) => (
    <Pic w={BOARD_W} h={BOARD_H}>
      <Frame />
      {/* The picture stands in the middle of the task, not on the left where the app keeps room for the crayons. */}
      <g transform={`translate(${(BOARD_W - 500) / 2 - PIC_X} 0)`}>
        {[...task.parts].reverse().map((pt, k) => (
          <path key={k} d={pt.d} fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        ))}
      </g>
    </Pic>
  )
});

export const STUDIO_SHEETS = [roadSheet, linesSheet, cutSheet, dotsSheet, copySheet, mazeSheet, colourSheet];
