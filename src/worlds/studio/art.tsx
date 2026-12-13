import type { ReactNode } from 'react';
import type { Mood } from '../../lib/types';

// Festőműhely's drawings: Pötty the ladybird painter, the paint drop she pays in, each game's place on the island,
// the little car, the scissors, and the studio on the map. Flat shapes with a dark ink outline, like Csepi, Csavar
// and Kakukk.

export const INK = '#10233A';
export const RED = '#D9485F';
export const RED_DEEP = '#A8324A';
export const PAPER = '#FFFDF7';
/** The palette that comes back everywhere in the studio: on the easel, the paint pots, the island. */
export const PAINTS = ['#E5484D', '#FFC93C', '#2E86DE', '#3D8F3F', '#F59AB0', '#7A4FB5', '#F08A24', '#4FB7B3'];

// ---------- Pötty ----------

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'cheer' || mood === 'sleep') {
    const d = mood === 'sleep' ? 'M42 52 Q48 58 54 52 M66 52 Q72 58 78 52' : 'M42 55 Q48 46 54 55 M66 55 Q72 46 78 55';
    return <path d={d} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />;
  }
  const [dx, dy] = mood === 'think' ? [2, -3] : mood === 'oops' ? [0, 2] : [0, 0];
  return (
    <g>
      <circle cx="48" cy="52" r="9" fill="#FFFFFF" />
      <circle cx="72" cy="52" r="9" fill="#FFFFFF" />
      <g transform={`translate(${dx} ${dy})`}>
        <circle cx="49" cy="53" r="4.6" fill={INK} />
        <circle cx="73" cy="53" r="4.6" fill={INK} />
        <circle cx="50.6" cy="51.4" r="1.6" fill="#FFFFFF" />
        <circle cx="74.6" cy="51.4" r="1.6" fill="#FFFFFF" />
      </g>
      {mood === 'oops' && <path d="M39 39 L52 36 M81 39 L68 36" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />}
    </g>
  );
}

/**
 * Pötty in a 120 × 150 box: a ladybird standing up, red wing-cases with black dots, a round black head with a white
 * smile, two curly feelers, a painter's beret, and a brush in one hand with a drop of red on its tip.
 */
function PottyBody({ mood }: { mood: Mood }) {
  const line = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const cheer = mood === 'cheer';
  return (
    <>
      {/* feet */}
      <path d="M46 140 v8 h-10 M74 140 v8 h10" fill="none" {...line} />
      {/* the arm with the brush, raised when cheering */}
      {cheer ? <path d="M92 92 L108 70" fill="none" {...line} /> : <path d="M92 98 L108 108" fill="none" {...line} />}
      <g transform={cheer ? 'translate(108 70) rotate(-30)' : 'translate(108 108) rotate(40)'}>
        <rect x="-3" y="-30" width="6" height="30" rx="2" fill="#C98B50" stroke={INK} strokeWidth="2.5" />
        <path d="M-5 -30 H5 L4 -38 C3 -44 -3 -44 -4 -38 Z" fill={RED} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      <path d="M28 98 L14 110" fill="none" {...line} />
      {/* body: black under the wings, the wing-cases parted at the bottom */}
      <ellipse cx="60" cy="104" rx="36" ry="40" fill={INK} />
      <path d="M60 66 C30 66 22 96 26 118 C30 136 48 144 58 142 L60 66 Z" fill={RED} {...line} />
      <path d="M60 66 C90 66 98 96 94 118 C90 136 72 144 62 142 L60 66 Z" fill={RED} {...line} />
      <g fill={INK}>
        <circle cx="42" cy="88" r="6" />
        <circle cx="38" cy="114" r="5" />
        <circle cx="50" cy="128" r="4" />
        <circle cx="78" cy="88" r="6" />
        <circle cx="82" cy="114" r="5" />
        <circle cx="70" cy="128" r="4" />
      </g>
      {/* head and feelers */}
      <path d="M48 24 C44 14 36 12 32 16 M72 24 C76 14 84 12 88 16" fill="none" {...line} />
      <circle cx="31" cy="16" r="4.5" fill={INK} />
      <circle cx="89" cy="16" r="4.5" fill={INK} />
      <circle cx="60" cy="54" r="30" fill={INK} />
      {/* the beret */}
      <path d="M34 36 C36 20 84 20 86 36 C76 30 44 30 34 36 Z" fill="#2E86DE" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="60" cy="22" r="3.5" fill="#2E86DE" stroke={INK} strokeWidth="2.5" />
      <Eyes mood={mood} />
      <circle cx="40" cy="64" r="4" fill="#F59AB0" opacity="0.8" />
      <circle cx="80" cy="64" r="4" fill="#F59AB0" opacity="0.8" />
      {mood === 'oops' ? (
        <ellipse cx="60" cy="70" rx="5" ry="4" fill="#FFFFFF" />
      ) : mood === 'think' ? (
        <path d="M53 70 H67" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      ) : (
        <path d={cheer ? 'M50 66 Q60 78 70 66 Z' : 'M51 67 Q60 74 69 67'} fill={cheer ? '#FFFFFF' : 'none'} stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </>
  );
}

/** Pötty standing, as a guide: about as tall as Csepi for the same width. */
export function Potty({ mood = 'smile', width = 84, className }: { mood?: Mood; width?: number; className?: string }) {
  return (
    <svg className={className} role="img" aria-label="Pötty" width={Math.round(width * 1.05)} height={Math.round(width * 1.4)} viewBox="0 4 124 152">
      <PottyBody mood={mood} />
    </svg>
  );
}

/** Pötty asleep on a soft brush-rag under the easel: the rest screen after the Festőműhely. Laid out by .rest-scene. */
export function PottyResting({ night = false }: { night?: boolean }) {
  return (
    <svg className="rest-scene__art" viewBox="0 0 320 240" role="img" aria-label="Pötty alszik a festőállvány alatt">
      {night && <path d="M262 30 a24 24 0 1 0 20 38 a18 18 0 1 1 -20 -38 Z" fill="#FFE08A" />}
      <path d="M40 210 L90 40 M200 210 L150 40 M120 210 V60" stroke="#C98B50" strokeWidth="8" strokeLinecap="round" />
      <rect x="70" y="50" width="100" height="80" rx="4" fill={PAPER} stroke={INK} strokeWidth="4" />
      <path d="M84 110 C100 80 120 120 140 84 C146 74 154 74 158 80" fill="none" stroke={PAINTS[2]} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="200" cy="212" rx="100" ry="18" fill={night ? '#5A2E3A' : '#F7D9DE'} />
      <g transform="translate(150 96) scale(0.8)">
        <PottyBody mood="sleep" />
      </g>
      <text x="258" y="120" fontFamily="'Baloo 2', sans-serif" fontSize="26" fontWeight="800" fill={night ? '#FFFFFF' : RED_DEEP}>
        z
      </text>
      <text x="274" y="98" fontFamily="'Baloo 2', sans-serif" fontSize="20" fontWeight="800" fill={night ? '#FFFFFF' : RED_DEEP}>
        z
      </text>
    </svg>
  );
}

// ---------- paint ----------

/** Festőműhely's reward: a drop of paint, in the studio's rainbow of stripes. */
export function PaintDrop({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <clipPath id="paint-drop-clip">
          <path d="M20 3 C26 13 33 19 33 26 a13 13 0 0 1 -26 0 C7 19 14 13 20 3 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#paint-drop-clip)">
        <rect x="0" y="0" width="40" height="40" fill="#E5484D" />
        <rect x="0" y="22" width="40" height="7" fill="#FFC93C" />
        <rect x="0" y="29" width="40" height="12" fill="#2E86DE" />
      </g>
      <path d="M20 3 C26 13 33 19 33 26 a13 13 0 0 1 -26 0 C7 19 14 13 20 3 Z" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M13 24 C13 20 15 17 17 15" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** A pot of paint, open, one of the studio's colours. */
export function PaintPot({ color, size = 60 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
      <path d="M10 22 H50 L46 54 H14 Z" fill="#E9EEF4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="30" cy="22" rx="20" ry="6" fill={color} stroke={INK} strokeWidth="3" />
      <path d="M44 24 C46 30 44 34 42 36" stroke={color} strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The day's play time on the sign: a paint tube squeezed flatter as play time is used. */
export function PaintGauge({ left }: { left: number }) {
  const k = Math.max(0, Math.min(1, left));
  return (
    <svg className="play-timer__gauge" width="80" height="56" viewBox="0 0 80 56" aria-hidden="true">
      <path d="M6 14 H56 L68 22 V34 L56 42 H6 Z" className="play-timer__empty play-timer__outline" strokeWidth="4" strokeLinejoin="round" />
      <rect x="10" y="18" width={Math.round(44 * k)} height="20" rx="4" className="play-timer__fill" />
      <rect x="68" y="23" width="9" height="10" rx="2" className="play-timer__cap" />
    </svg>
  );
}

// ---------- the island's places ----------

const placeSvg = (children: ReactNode) => (
  <svg width="140" height="120" viewBox="-70 -70 140 120" aria-hidden="true">
    {children}
  </svg>
);

/** Kanyargós út: a winding road with Pötty's car on it. */
export function RoadArt() {
  return placeSvg(
    <>
      <path d="M-60 30 C-30 30 -40 -30 0 -30 S30 20 60 -40" fill="none" stroke="#8FA3B8" strokeWidth="26" strokeLinecap="round" />
      <path d="M-60 30 C-30 30 -40 -30 0 -30 S30 20 60 -40" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="8 8" strokeLinecap="round" />
      <g transform="translate(-6 -32) scale(0.55)">
        <Car />
      </g>
      <path d="M56 -40 V-66 L74 -60 L56 -54" fill={RED} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </>
  );
}

/** Vonalvarázs: a brush painting a wave and loops. */
export function LinesArt() {
  return placeSvg(
    <>
      <rect x="-62" y="-50" width="124" height="88" rx="10" fill={PAPER} stroke={INK} strokeWidth="3.5" />
      <path d="M-48 -18 q12 -20 24 0 t24 0 t24 0 t24 0" fill="none" stroke={PAINTS[2]} strokeWidth="6" strokeLinecap="round" />
      <path d="M-48 18 c10 0 14 -22 6 -22 s-6 22 6 22 c10 0 14 -22 6 -22 s-6 22 6 22 c10 0 14 -22 6 -22 s-6 22 6 22" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

/** Ollócska: scissors cutting along a dashed line. */
export function CutArt() {
  return placeSvg(
    <>
      <rect x="-62" y="-48" width="124" height="84" rx="6" fill="#FFF1C4" stroke={INK} strokeWidth="3.5" />
      <path d="M-62 -4 H62" stroke={INK} strokeWidth="3" strokeDasharray="7 7" />
      <g transform="translate(6 -4) scale(0.8)">
        <Scissors />
      </g>
    </>
  );
}

/** Pontról pontra: numbered dots, half joined into a star. */
export function DotsArt() {
  const pts: [number, number][] = [
    [0, -52],
    [14, -16],
    [52, -14],
    [22, 8],
    [32, 44],
    [0, 22],
    [-32, 44],
    [-22, 8],
    [-52, -14],
    [-14, -16]
  ];
  return placeSvg(
    <>
      <path d={`M${pts.slice(0, 6).map(([x, y]) => `${x} ${y}`).join(' L')}`} fill="none" stroke="#7A4FB5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="6.5" fill={i < 6 ? '#7A4FB5' : '#FFFFFF'} stroke={INK} strokeWidth="2.5" />
        </g>
      ))}
    </>
  );
}

/** Formamásoló: a card with a shape on it, and the same shape drawn again beside it. */
export function CopyArt() {
  return placeSvg(
    <>
      <rect x="-66" y="-34" width="56" height="64" rx="8" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M-38 -22 V18 M-56 -2 H-20" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M-2 -2 H10" stroke="#8FA3B8" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 7" />
      <path d="M38 -24 C37 -10 39 6 38 20 M18 -1 C30 -3 44 -1 58 -2" fill="none" stroke={PAINTS[2]} strokeWidth="6" strokeLinecap="round" />
    </>
  );
}

/** Képtár: a framed picture on an easel. */
export function GalleryArt() {
  return placeSvg(
    <>
      <path d="M-40 46 L-10 -40 M40 46 L10 -40" stroke="#C98B50" strokeWidth="7" strokeLinecap="round" />
      <rect x="-48" y="-56" width="96" height="74" rx="4" fill="#F2B33D" stroke={INK} strokeWidth="3.5" />
      <rect x="-38" y="-46" width="76" height="54" fill={PAPER} />
      <circle cx="18" cy="-32" r="8" fill="#FFC93C" />
      <path d="M-38 8 L-14 -18 L4 0 L16 -10 L38 8 Z" fill="#3D8F3F" />
    </>
  );
}

// ---------- props ----------

/** Pötty's little paint car, facing right, in a 120 × 70 box around its middle. */
export function Car() {
  return (
    <g transform="translate(-60 -40)">
      <path d="M10 46 V32 C10 26 14 22 20 22 H36 L48 6 H84 L98 22 H106 C112 22 114 28 114 34 V46 Z" fill={RED} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M54 12 H70 V24 H46 Z M76 12 H82 L92 24 H76 Z" fill="#BFE6F8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="48" r="11" fill={INK} />
      <circle cx="32" cy="48" r="4" fill="#E9EEF4" />
      <circle cx="92" cy="48" r="11" fill={INK} />
      <circle cx="92" cy="48" r="4" fill="#E9EEF4" />
      <circle cx="26" cy="32" r="3" fill={INK} />
      <circle cx="70" cy="34" r="3" fill={INK} />
    </g>
  );
}

/** A pair of children's scissors, open, pointing right, its pivot on the point it is drawn at. */
export function Scissors({ open = true }: { open?: boolean }) {
  const a = open ? 16 : 4;
  return (
    <g>
      <g transform={`rotate(${-a})`}>
        <path d="M0 -3 L46 -3 C50 -3 52 0 50 2 L0 4 Z" fill="#D5DEE6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="-24" cy="-4" rx="16" ry="11" fill="none" stroke="#E5484D" strokeWidth="8" />
      </g>
      <g transform={`rotate(${a})`}>
        <path d="M0 3 L46 3 C50 3 52 0 50 -2 L0 -4 Z" fill="#D5DEE6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="-24" cy="4" rx="16" ry="11" fill="none" stroke="#E5484D" strokeWidth="8" />
      </g>
      <circle r="4" fill={INK} />
    </g>
  );
}

/** A star for a finished task: gold, or an empty outline for one not earned. */
export function TaskStar({ on, size = 54 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"
        fill={on ? '#FFC93C' : '#FFFFFF'}
        stroke={on ? '#C99A12' : '#C9D3DD'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ---------- the island and the map ----------

/** The easel standing in the middle of the island, a painting on it. */
export function EaselLandmark() {
  return (
    <g>
      <ellipse cx="0" cy="4" rx="60" ry="11" fill="#E9B8C0" />
      <path d="M-40 4 L-8 -150 M40 4 L8 -150 M0 4 V-120" stroke="#C98B50" strokeWidth="8" strokeLinecap="round" />
      <rect x="-58" y="-158" width="116" height="92" rx="4" fill={PAPER} stroke={INK} strokeWidth="4" />
      <circle cx="28" cy="-136" r="12" fill="#FFC93C" />
      <path d="M-58 -80 L-24 -116 L0 -92 L18 -106 L58 -76 V-66 H-58 Z" fill="#3D8F3F" />
      <path d="M-46 -132 c8 -8 16 8 24 0" fill="none" stroke="#2E86DE" strokeWidth="4" strokeLinecap="round" />
      <path d="M-62 -66 H62" stroke="#C98B50" strokeWidth="8" strokeLinecap="round" />
    </g>
  );
}

/** Pötty's island on the Kalandka map: the studio house with a skylight, the easel, paint pots. About 420 wide. */
export function StudioMapArt() {
  return (
    <g>
      <ellipse cx="0" cy="34" rx="100" ry="28" fill="#F7D9DE" />
      <g transform="translate(-110 34)">
        <rect x="-62" y="-90" width="124" height="90" fill={PAPER} stroke={INK} strokeWidth="5" />
        <path d="M-72 -88 L0 -142 L72 -88 Z" fill={RED} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M-12 -122 L22 -96 L40 -110 L4 -134 Z" fill="#BFE6F8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="-16" y="-48" width="32" height="48" fill="#8A5A3B" stroke={INK} strokeWidth="4" />
        <rect x="-50" y="-70" width="26" height="22" fill="#BFE6F8" stroke={INK} strokeWidth="3" />
        <rect x="24" y="-70" width="26" height="22" fill="#BFE6F8" stroke={INK} strokeWidth="3" />
      </g>
      <g transform="translate(70 38) scale(0.8)">
        <EaselLandmark />
      </g>
      {[PAINTS[0], PAINTS[1], PAINTS[2]].map((c, i) => (
        <g key={c} transform={`translate(${140 + i * 26} ${28 + (i % 2) * 8})`}>
          <path d="M-10 -14 H10 L8 4 H-8 Z" fill="#E9EEF4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="0" cy="-14" rx="10" ry="3.5" fill={c} stroke={INK} strokeWidth="2.5" />
        </g>
      ))}
    </g>
  );
}

/** Útvesztő: a little maze on paper, a red line finding its way to a paint pot. */
export function MazeArt() {
  return placeSvg(
    <>
      <rect x="-60" y="-56" width="120" height="96" rx="10" fill={PAPER} stroke={INK} strokeWidth="3.5" />
      <path d="M-44 -40 H44 M-44 24 H20 M-20 -40 V0 M4 -16 V24 M28 -40 V0 M-44 -40 V-12 M-44 8 V24 M44 -40 V24" fill="none" stroke="#A0693D" strokeWidth="6" strokeLinecap="round" />
      <path d="M-56 -2 H-32 V12 H-8 V-28 H16 V12 H36 V-12" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="-56" cy="-2" r="6" fill="#2F7D32" />
      <g transform="translate(36 -26)">
        <path d="M-10 0 H10 L8 16 H-8 Z" fill="#E9EEF4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="0" cy="0" rx="10" ry="3.5" fill={PAINTS[1]} stroke={INK} strokeWidth="2.5" />
      </g>
    </>
  );
}

/** Kifestő: a crayon colouring a flower, the colour kept inside its outline. */
export function ColourArt() {
  return placeSvg(
    <>
      <rect x="-62" y="-50" width="124" height="88" rx="10" fill={PAPER} stroke={INK} strokeWidth="3.5" />
      <g transform="translate(-12 -6)" stroke={INK} strokeWidth="3">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-17" rx="10" ry="15" transform={`rotate(${a})`} fill={a < 150 ? PAINTS[5] : PAPER} />
        ))}
        <circle r="8" fill={PAINTS[2]} />
      </g>
      <g transform="translate(40 -26) rotate(35)">
        <rect x="-7" y="-26" width="14" height="44" rx="3" fill={PAINTS[5]} stroke={INK} strokeWidth="3" />
        <path d="M-7 18 L0 32 L7 18 Z" fill="#F2D3A8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </g>
    </>
  );
}
