import { useId } from 'react';
import { litPath, moonPhase, type MoonPhase } from '../lib/moon';

// The "Holdfény" moon of the rest screen's night sky: tonight's real phase, drawn in a 200 × 200 box (centre 100,
// radius 96) and placed by the caller. The seas and craters sit where they are on the real near side, so the picture
// is our moon; the dark side keeps a faint outline and a little earthshine, so even a new moon reads as night.
// Still, like the rest of the screen: nothing in it moves.

/** The dark seas (maria), seen from the north: Procellarum on the left, Imbrium, Frigoris, Serenitatis, Tranquillitatis, Crisium, Fecunditatis, Nectaris, Nubium. */
const MARIA = [
  'M26 76 C18 98 22 126 34 144 C46 160 62 152 64 134 C66 116 60 100 64 86 C68 72 52 60 40 62 C34 63 30 68 26 76 Z',
  'M56 54 C66 40 90 40 98 54 C106 68 96 86 80 88 C64 90 48 70 56 54 Z',
  'M48 38 C66 28 108 26 142 34 C132 42 102 40 78 44 C64 47 54 46 48 38 Z',
  'M106 54 C116 44 134 48 138 60 C141 72 128 80 116 78 C105 76 99 62 106 54 Z',
  'M116 84 C128 76 148 82 152 96 C155 110 140 118 126 114 C113 110 107 92 116 84 Z',
  'M156 70 C162 64 176 66 178 76 C180 86 168 90 160 86 C154 82 152 75 156 70 Z',
  'M148 114 C158 108 170 116 168 128 C166 140 154 144 147 134 C142 126 143 118 148 114 Z',
  'M128 122 C136 118 146 124 144 134 C142 142 132 142 128 136 C125 131 124 125 128 122 Z',
  'M68 128 C78 118 98 122 102 136 C105 147 92 154 80 152 C68 150 62 138 68 128 Z'
];

const CRATERS = [
  { x: 74, y: 100, r: 4.5 },
  { x: 46, y: 104, r: 3.5 },
  { x: 112, y: 150, r: 4 },
  { x: 128, y: 168, r: 3 },
  { x: 60, y: 168, r: 3.5 },
  { x: 150, y: 152, r: 3 },
  { x: 104, y: 98, r: 2.5 },
  { x: 36, y: 132, r: 2.5 }
];

/** Tycho, the bright crater near the bottom, and the rays it throws across the face. */
const TYCHO = { x: 92, y: 170 };
const RAYS = [
  [40, 140],
  [70, 112],
  [120, 110],
  [160, 140],
  [150, 186],
  [60, 190],
  [98, 120]
];

/**
 * The moon at (cx, cy) with radius r in the caller's SVG. `phase` defaults to tonight's; pass one to draw another night.
 */
export function NightMoon({ cx, cy, r, phase = moonPhase() }: { cx: number; cy: number; r: number; phase?: MoonPhase }) {
  const id = useId().replace(/:/g, '');
  const lit = litPath(phase, 100, 100, 96);
  const s = r / 96;
  return (
    <g transform={`translate(${cx - 100 * s} ${cy - 100 * s}) scale(${s})`}>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0.55" stopColor="#FFF1C4" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFF1C4" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-limb`} cx="0.42" cy="0.4" r="0.62">
          <stop offset="0" stopColor="#FCF8EA" />
          <stop offset="0.7" stopColor="#EEE6CB" />
          <stop offset="1" stopColor="#D6CBA8" />
        </radialGradient>
        {/* A soft edge between day and night on the moon. */}
        <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <mask id={`${id}-lit`}>{lit && <path d={lit} fill="#FFFFFF" filter={`url(#${id}-soft)`} />}</mask>
      </defs>
      {/* A faint halo that grows with the lit part. */}
      <circle cx="100" cy="100" r="128" fill={`url(#${id}-glow)`} opacity={0.25 + 0.75 * phase.lit} />
      {/* The dark side: earthshine, the seas just visible, and a faint outline of the whole disc. */}
      <circle cx="100" cy="100" r="96" fill="#263F66" />
      {MARIA.map((d) => (
        <path key={d} d={d} fill="#203658" opacity="0.85" />
      ))}
      <circle cx="100" cy="100" r="96" fill="none" stroke="#FFF1C4" strokeOpacity="0.28" strokeWidth="2.5" />
      {/* The lit side: a pale disc, a little darker at the rim, with the seas, Tycho's rays and the craters. */}
      <g mask={`url(#${id}-lit)`}>
        <circle cx="100" cy="100" r="96" fill={`url(#${id}-limb)`} />
        {MARIA.map((d) => (
          <path key={d} d={d} fill="#BFB79C" opacity="0.8" />
        ))}
        {RAYS.map(([x, y]) => (
          <line key={`${x} ${y}`} x1={TYCHO.x} y1={TYCHO.y} x2={x} y2={y} stroke="#FFFDF4" strokeOpacity="0.45" strokeWidth="1.4" />
        ))}
        {CRATERS.map((c) => (
          <g key={`${c.x} ${c.y}`}>
            <circle cx={c.x} cy={c.y} r={c.r} fill="#D9D0B2" stroke="#B4AC90" strokeWidth="1.4" />
            <circle cx={c.x - 0.8} cy={c.y - 0.8} r={c.r} fill="none" stroke="#FFFBEE" strokeOpacity="0.55" strokeWidth="1" />
          </g>
        ))}
        <circle cx={TYCHO.x} cy={TYCHO.y} r="4.5" fill="#FFFDF4" />
      </g>
    </g>
  );
}
