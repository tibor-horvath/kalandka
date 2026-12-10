import { EaselLandmark } from '../worlds/studio/art';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { FitBox } from './FitBox';
import { useForm, useWideStage, type Form } from './Stage';
import { StickerBookArt } from './stickers';
import { BoatArt } from './boat';
import { MiniMap } from './hub';
import { DoneTick, GuideFigure, type GuideId } from './ui';

// A world's home: its island, every game a place along one trail from the boat's dock.
// The tablet draws the island on the whole stage; phones draw a tall (portrait) or wide (landscape)
// island in the room left under or beside Csepi, scaled to fit.

export type IslandWorld = 'garden' | 'robot' | 'tower' | 'studio';

/** What a place's badge asks: something new, something waiting for care, or how far the child got. One badge per place. */
export type BadgeKind = 'new' | 'care' | 'level';

/**
 * A badge is a picture, not words, so a child who cannot read yet knows it: a sun-yellow star for new, a drop for care,
 * the level's digit for how far. `text` is read out with the place's name; `level` is the digit drawn on a level badge.
 */
export interface Badge {
  text: string;
  kind: BadgeKind;
  level?: number;
}

/** One game on a world's home screen: a place on the island. */
export interface Place {
  id: string;
  name: string;
  /** The button's accessible name. */
  label: string;
  art: ReactNode;
  badge?: Badge | null;
  /** Where a new child begins: the island rings it once after arriving. */
  start?: boolean;
  /** A place still asleep: a ring round its window fills as it nears opening (`progress`, 0–1); the tap explains what opens it. */
  locked?: { progress: number; onTap: () => void };
  /** A game still being made: shown on the trail with a "Hamarosan" tag; the tap says it is coming. */
  soon?: () => void;
  onOpen?: () => void;
}

/** The reward place (Kiskertem, Robotépítő), off the trail's end like the sticker album. */
export interface RewardPlace {
  /** The screen it opens, so its door can find it. */
  id?: string;
  label: string;
  name: string;
  art: ReactNode;
  icon: ReactNode;
  count: number;
  unit: string;
  badge: RewardBadge | null;
  onClick: () => void;
}

/** What waits at the reward place: a visitor, a gift ready to give, something to plant, cook or build, or a new robot. Drawn as a picture; `text` is read out. */
export type RewardBadgeKind = 'visitor' | 'gift' | 'plant' | 'cook' | 'build' | 'new';

export interface RewardBadge {
  text: string;
  kind: RewardBadgeKind;
}

/** The sticker album (Matricáim), off the trail beside it: the world's stickers are earned in its games. */
export interface BookPlace {
  /** Stickers earned in this world. */
  count: number;
  onOpen: () => void;
}

interface Pt {
  x: number;
  y: number;
}

/**
 * A creature living on the island, drawn by its role: in the garden two rabbits and a carrot,
 * in the workshop two little robots and a gear. They breathe, sway or turn slowly and never take a tap.
 */
type CritterSpot = Pt & { role: 0 | 1 | 2 };

/** Everything drawn on one island, in its own coordinates (w × h). */
interface Geometry {
  w: number;
  h: number;
  shore: string;
  /** The tablet workshop island is the garden's shore turned around. */
  shoreMirror?: boolean;
  /** The whole scene turned around (the phone workshop islands mirror the garden's). */
  flip?: boolean;
  /** The sandy rim around the shore. */
  sand: number;
  /** Paler grass patches (the garden only). */
  meadows: (Pt & { rx: number; ry: number })[];
  /** Trees in the garden, crates in the workshop. */
  props: (Pt & { r: number })[];
  /** Flowers in the garden, bolts in the workshop. */
  dots: Pt[];
  dotR: number;
  pier: { planks: string[]; deck: string; plankW: number; deckW: number };
  /** The short walk from the pier to the first place, and the trail through the games (the reward and the album stand beside it). */
  walk: string;
  trail: string;
  trailW: number;
  dotW: number;
  dotGap: number;
  boat: string;
  waves: Pt[];
  waveK: number;
  tile: number;
  /**
   * Where each place's picture is centred, in trail order: Vegyes kör where the walk from the dock meets the trail,
   * the seven games, then (on the tablet) the reward on Kincseim. Phones keep the reward in the bar under the island.
   */
  spots: Pt[];
  /** Where the sticker album's picture is centred, on the grass beside the trail. */
  book: Pt;
  /** Where the bottom of the play-time sign sits, and how big the sign is drawn there. */
  timer: Pt & { scale: number };
  critters: CritterSpot[];
  /** Tablets: Kincseim, the small island off the shore holding the reward place and the sticker album, and its sign. */
  islet?: { shore: string; sign: Pt };
}

const SHORE_TABLET =
  'M150 520 C140 360 330 250 520 260 C650 200 860 210 990 290 C1110 360 1100 500 1010 590 C960 640 900 640 860 690 C800 770 700 790 560 775 C380 790 210 740 165 640 C150 600 150 560 150 520 Z';
/** Kincseim, off the island's bottom-right corner (bottom-left in the turned-around workshop). */
const ISLET_TABLET = 'M950 725 C945 655 1015 628 1075 630 C1145 632 1180 678 1176 735 C1172 795 1108 822 1052 820 C990 818 953 782 950 725 Z';

const GARDEN_TABLET: Geometry = {
  w: 1180,
  h: 820,
  shore: SHORE_TABLET,
  sand: 44,
  meadows: [
    { x: 700, y: 430, rx: 170, ry: 60 },
    { x: 330, y: 450, rx: 90, ry: 40 }
  ],
  props: [
    { x: 960, y: 560, r: 26 },
    { x: 221, y: 378, r: 30 },
    { x: 1014, y: 325, r: 24 },
    { x: 585, y: 728, r: 22 }
  ],
  dots: [
    { x: 520, y: 430 },
    { x: 535, y: 418 },
    { x: 700, y: 690 },
    { x: 716, y: 702 },
    { x: 330, y: 720 }
  ],
  dotR: 7,
  pier: { planks: ['M150 735 L230 690', 'M160 752 L240 707'], deck: 'M195 712 L265 672', plankW: 10, deckW: 30 },
  walk: 'M265 672 C260 640 265 600 280 560',
  trail: 'M280 540 C330 450 360 380 430 360 S560 280 630 295 S780 280 840 300 S970 390 990 480 S880 560 815 555 S700 545 630 548 S520 600 450 600',
  trailW: 26,
  dotW: 5,
  dotGap: 16,
  boat: 'translate(92 748) rotate(-28)',
  waves: [
    { x: 60, y: 300 },
    { x: 1060, y: 200 },
    { x: 70, y: 790 },
    { x: 1080, y: 760 },
    { x: 40, y: 150 }
  ],
  waveK: 1,
  tile: 60,
  spots: [
    { x: 280, y: 540 },
    { x: 430, y: 360 },
    { x: 630, y: 295 },
    { x: 840, y: 300 },
    { x: 990, y: 480 },
    { x: 815, y: 555 },
    { x: 630, y: 548 },
    { x: 450, y: 600 },
    { x: 995, y: 700 }
  ],
  book: { x: 1105, y: 712 },
  timer: { x: 1050, y: 366, scale: 1 },
  critters: [
    { x: 700, y: 470, role: 0 },
    { x: 640, y: 730, role: 1 },
    { x: 690, y: 740, role: 2 }
  ],
  islet: { shore: ISLET_TABLET, sign: { x: 1100, y: 632 } }
};

/** The workshop on the tablet: the shore turned around, its wide machines placed on their own. */
const ROBOT_TABLET: Geometry = {
  ...GARDEN_TABLET,
  shoreMirror: true,
  meadows: [],
  props: [
    { x: 1012, y: 388, r: 22 },
    { x: 1027, y: 355, r: 17 },
    { x: 560, y: 707, r: 20 }
  ],
  dots: [
    { x: 680, y: 460 },
    { x: 330, y: 680 },
    { x: 880, y: 300 }
  ],
  dotR: 6,
  pier: { planks: ['M1030 735 L950 690', 'M1020 752 L940 707'], deck: 'M985 712 L915 672', plankW: 10, deckW: 30 },
  walk: 'M915 672 C915 630 920 590 930 560',
  trail: 'M930 540 S800 430 760 380 S640 290 560 300 S420 300 350 320 S230 400 230 480 S330 590 400 590 S510 550 575 548 S680 600 750 600',
  boat: 'translate(1088 748) rotate(28) scale(-1 1)',
  waves: [
    { x: 1040, y: 300 },
    { x: 40, y: 200 },
    { x: 1010, y: 790 },
    { x: 40, y: 770 },
    { x: 1060, y: 150 }
  ],
  spots: [
    { x: 930, y: 540 },
    { x: 760, y: 380 },
    { x: 560, y: 300 },
    { x: 350, y: 320 },
    { x: 230, y: 480 },
    { x: 400, y: 590 },
    { x: 575, y: 548 },
    { x: 750, y: 600 },
    { x: 185, y: 700 }
  ],
  book: { x: 75, y: 712 },
  timer: { x: 1000, y: 386, scale: 1 },
  critters: [
    { x: 480, y: 470, role: 0 },
    { x: 600, y: 735, role: 1 },
    { x: 880, y: 750, role: 2 }
  ],
  islet: { shore: ISLET_TABLET, sign: { x: 80, y: 632 } }
};

/** Portrait phones: a tall island, the trail winding up from the dock in four rows of two. */
const GARDEN_PORTRAIT: Geometry = {
  w: 390,
  h: 670,
  shore:
    'M44 130 C34 45 120 12 200 16 C292 10 358 52 352 150 C362 260 340 350 350 450 C360 542 318 602 220 606 C150 610 70 604 52 546 C34 470 52 370 40 270 C34 220 48 175 44 130 Z',
  sand: 26,
  meadows: [
    { x: 195, y: 300, rx: 70, ry: 30 },
    { x: 200, y: 160, rx: 60, ry: 24 }
  ],
  props: [{ x: 200, y: 600, r: 16 }],
  dots: [
    { x: 188, y: 305 },
    { x: 196, y: 299 },
    { x: 204, y: 313 },
    { x: 330, y: 290 }
  ],
  dotR: 5,
  pier: { planks: ['M70 636 L96 600', 'M84 644 L108 606'], deck: 'M78 630 L104 592', plankW: 7, deckW: 20 },
  walk: 'M104 592 C105 580 105 572 105 566',
  trail: 'M105 545 L285 545 C342 545 342 385 285 385 L105 385 C48 385 48 225 105 225 L285 225 C342 225 342 65 285 65 L105 65',
  trailW: 18,
  dotW: 4,
  dotGap: 12,
  boat: 'translate(46 656) rotate(-14) scale(.62)',
  waves: [
    { x: 300, y: 648 },
    { x: 6, y: 300 },
    { x: 200, y: 658 }
  ],
  waveK: 0.6,
  tile: 40,
  spots: [
    { x: 105, y: 545 },
    { x: 285, y: 545 },
    { x: 285, y: 385 },
    { x: 105, y: 385 },
    { x: 105, y: 225 },
    { x: 285, y: 225 },
    { x: 285, y: 65 },
    { x: 105, y: 65 }
  ],
  book: { x: 195, y: 465 },
  timer: { x: 195, y: 664, scale: 0.55 },
  critters: [
    { x: 195, y: 312, role: 0 },
    { x: 195, y: 478, role: 1 },
    { x: 195, y: 148, role: 2 }
  ]
};

/** Landscape phones: a wide island beside Csepi, the trail out along the bottom row and back along the top. */
const GARDEN_LANDSCAPE: Geometry = {
  w: 624,
  h: 390,
  shore: 'M12 200 C6 80 96 22 316 24 C536 20 612 70 610 190 C612 310 556 368 336 366 C126 370 18 330 12 200 Z',
  sand: 22,
  meadows: [{ x: 286, y: 186, rx: 120, ry: 26 }],
  props: [
    { x: 581, y: 144, r: 15 },
    { x: 149, y: 326, r: 13 }
  ],
  dots: [
    { x: 148, y: 182 },
    { x: 158, y: 188 },
    { x: 428, y: 190 },
    { x: 560, y: 196 }
  ],
  dotR: 4,
  pier: { planks: ['M32 372 L50 340', 'M44 378 L62 346'], deck: 'M40 366 L60 334', plankW: 6, deckW: 16 },
  walk: 'M60 334 C66 322 70 314 76 304',
  trail: 'M76 268 L496 268 C568 268 568 104 496 104 L76 104',
  trailW: 15,
  dotW: 3.5,
  dotGap: 11,
  boat: 'translate(18 378) rotate(-20) scale(.48)',
  waves: [
    { x: 260, y: 382 },
    { x: 560, y: 384 },
    { x: 470, y: 8 }
  ],
  waveK: 0.6,
  tile: 40,
  spots: [
    { x: 76, y: 268 },
    { x: 216, y: 268 },
    { x: 356, y: 268 },
    { x: 496, y: 268 },
    { x: 496, y: 104 },
    { x: 356, y: 104 },
    { x: 216, y: 104 },
    { x: 76, y: 104 }
  ],
  book: { x: 576, y: 326 },
  timer: { x: 286, y: 216, scale: 0.55 },
  critters: [
    { x: 426, y: 196, role: 0 },
    { x: 556, y: 322, role: 1 },
    { x: 584, y: 330, role: 2 }
  ]
};

/** The workshop's phone islands: the garden's turned around, so its dock and trail start on the other side. */
const mirrored = (g: Geometry): Geometry => ({ ...g, flip: true, meadows: [], spots: g.spots.map((p) => ({ x: g.w - p.x, y: p.y })), book: { x: g.w - g.book.x, y: g.book.y }, timer: { ...g.timer, x: g.w - g.timer.x } });

/** The Óratorony on the tablet: the garden's shore and trail, a cobbled square in the middle where the meadow was, and its clock tower. */
const TOWER_TABLET: Geometry = {
  ...GARDEN_TABLET,
  meadows: [{ x: 700, y: 430, rx: 150, ry: 56 }],
  props: [
    { x: 221, y: 378, r: 26 },
    { x: 1014, y: 325, r: 24 },
    { x: 585, y: 728, r: 22 }
  ],
  critters: [
    { x: 700, y: 452, role: 0 },
    { x: 640, y: 730, role: 1 },
    { x: 690, y: 740, role: 2 }
  ]
};

/**
 * The Festőműhely on the tablet: the garden's shore and trail, its five games and two still to come along it, and a
 * soft pink square in the middle where Pötty's easel stands.
 */
const STUDIO_TABLET: Geometry = {
  ...GARDEN_TABLET,
  meadows: [{ x: 735, y: 460, rx: 70, ry: 28 }],
  props: [
    { x: 221, y: 378, r: 26 },
    { x: 1014, y: 325, r: 24 },
    { x: 330, y: 700, r: 22 }
  ],
  critters: [
    { x: 560, y: 470, role: 0 },
    { x: 610, y: 745, role: 1 },
    { x: 700, y: 735, role: 2 }
  ]
};

/** The Festőműhely's phone islands: the garden's, games still to come included. */
const STUDIO_PORTRAIT: Geometry = { ...GARDEN_PORTRAIT, meadows: [] };
const STUDIO_LANDSCAPE: Geometry = GARDEN_LANDSCAPE;

const GEOMETRY: Record<IslandWorld, Record<Form, Geometry>> = {
  garden: { tablet: GARDEN_TABLET, portrait: GARDEN_PORTRAIT, landscape: GARDEN_LANDSCAPE },
  tower: { tablet: TOWER_TABLET, portrait: { ...GARDEN_PORTRAIT, meadows: [] }, landscape: { ...GARDEN_LANDSCAPE, meadows: [] } },
  robot: { tablet: ROBOT_TABLET, portrait: mirrored(GARDEN_PORTRAIT), landscape: mirrored(GARDEN_LANDSCAPE) },
  studio: { tablet: STUDIO_TABLET, portrait: STUDIO_PORTRAIT, landscape: STUDIO_LANDSCAPE }
};

/** How far the tablet island may be drawn out sideways on a wide stage. */
const WIDE_STRETCH = 1.45;
/** The tablet island's own width, inside the stage's margins. */
const ISLAND_SPAN = 950;

/** Maps every x of an absolute path (M, L, C, S and Z only, as the tablet paths are drawn), leaving each y. */
const mapPath = (d: string, fx: (x: number) => number) => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 ? n : String(Math.round(fx(Number(n))))));
};

/**
 * The tablet island on a stage `extra` px wider: the shore and the trail are drawn out sideways and the places,
 * trees and the dock move along with them, while every picture keeps its own size.
 */
function widen(g: Geometry, extra: number): Geometry {
  if (extra <= 0) return g;
  const w = g.w + extra;
  const k = Math.min(WIDE_STRETCH, Math.max(1, (w - (g.w - ISLAND_SPAN)) / ISLAND_SPAN));
  const X = (x: number) => w / 2 + (x - g.w / 2) * k;
  const at = <T extends Pt>(p: T): T => ({ ...p, x: Math.round(X(p.x)) });
  // The pier and the boat keep their shape and move with the walk's start, where the trail leaves the dock.
  const dock = Number(/^M(-?[\d.]+)/.exec(g.walk)?.[1] ?? 0);
  const shift = Math.round(X(dock) - dock);
  return {
    ...g,
    w,
    shore: g.shoreMirror ? mapPath(g.shore, (x) => X(g.w - x)) : mapPath(g.shore, X),
    shoreMirror: false,
    meadows: g.meadows.map((m) => ({ ...at(m), rx: m.rx * k })),
    props: g.props.map(at),
    dots: g.dots.map(at),
    pier: { ...g.pier, planks: g.pier.planks.map((d) => mapPath(d, (x) => x + shift)), deck: mapPath(g.pier.deck, (x) => x + shift) },
    walk: mapPath(g.walk, X),
    trail: mapPath(g.trail, X),
    boat: `translate(${shift} 0) ${g.boat}`,
    waves: g.waves.map((p) => ({ ...p, x: Math.round((p.x * w) / g.w) })),
    spots: g.spots.map(at),
    book: at(g.book),
    timer: at(g.timer),
    critters: g.critters.map(at),
    islet: g.islet && { shore: g.shoreMirror ? mapPath(g.islet.shore, (x) => X(g.w - x)) : mapPath(g.islet.shore, X), sign: at(g.islet.sign) }
  };
}

/** The arrival (s): the island rises, the trail draws, then the places pop up along it one by one. */
const FIRST_SPOT = 0.35;
const SPOT_STEP = 0.07;
/** Leaving for the map (ms): the places go in reverse, the boat sails off, the island sinks away. */
const LEAVE_MS = 850;
/** Opening a game (ms): the place hops and its door opens before the game takes over. */
const ENTER_MS = 450;

/** Back from a game: the island is already in place, only the game's own place lands, with a tick for a task solved there. */
export interface Return {
  id: string;
  solved: boolean;
  landed: boolean;
}

const COLORS = {
  garden: { sand: '#F3DFA8', ground: '#A6D676', meadow: '#B4DE88', path: '#EFD9A0', pathDots: '#E0B95E', islet: '#B4DE88', wave: '#D8F0FB', plank: '#5A3B26', deck: '#C99A6B' },
  robot: { sand: '#E6DCC4', ground: 'url(#island-tiles)', meadow: '', path: '#E9EEF4', pathDots: '#F2B33D', islet: '#DFE7F0', wave: '#DCEBF6', plank: '#4F5F72', deck: '#8FA3BA' },
  tower: { sand: '#F3DFA8', ground: '#BFE08F', meadow: '#E7D7BC', path: '#EFD9A0', pathDots: '#C8A35E', islet: '#CFE8A8', wave: '#D8F0FB', plank: '#5A3B26', deck: '#C99A6B' },
  studio: { sand: '#F3DFA8', ground: '#B9DE8C', meadow: '#F7D9DE', path: '#F3E3C3', pathDots: '#D9485F', islet: '#C7E6A4', wave: '#D8F0FB', plank: '#5A3B26', deck: '#C99A6B' }
};

/** A loose bolt lying in the workshop, centred on its point. */
function BoltDot({ at, r }: { at: Pt; r: number }) {
  const h = r * 0.87;
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <path d={`M0 ${-r} L${h} ${-r / 2} V${r / 2} L0 ${r} L${-h} ${r / 2} V${-r / 2} Z`} fill="#B7C4D2" stroke="#5E7184" strokeWidth={r * 0.25} strokeLinejoin="round" />
      <circle r={r * 0.4} fill="#FFFFFF" stroke="#5E7184" strokeWidth={r * 0.22} />
    </g>
  );
}

function Rabbit() {
  return (
    <g stroke="#C9BFAE" strokeWidth="2">
      <ellipse cx="0" cy="-13" rx="18" ry="13" fill="#F7F2EA" />
      <circle cx="-18" cy="-16" r="5" fill="#FFFFFF" />
      <ellipse cx="13" cy="-41" rx="4" ry="11" fill="#F7F2EA" />
      <ellipse cx="21" cy="-40" rx="4" ry="11" fill="#F7F2EA" />
      <circle cx="16" cy="-23" r="10" fill="#F7F2EA" />
      <ellipse cx="21" cy="-40" rx="1.6" ry="7" fill="#F59AB0" stroke="none" />
      <circle cx="20" cy="-24" r="1.8" fill="#10233A" stroke="none" />
      <circle cx="25" cy="-19" r="1.6" fill="#F59AB0" stroke="none" />
    </g>
  );
}

function Carrot() {
  return (
    <g>
      <path d="M0 -14 l-6 -16 M0 -14 l5 -15" stroke="#4CAF50" strokeWidth="3" strokeLinecap="round" />
      <path d="M-5 -14 h10 l-5 14z" fill="#F08A24" />
    </g>
  );
}

/** A little workshop robot like Csavar, standing on its wheels; one of them waves. */
function LittleRobot({ waving }: { waving: boolean }) {
  const [body, head, hand] = waving ? ['#2E5FA8', '#4FB7B3', '#F2B33D'] : ['#E5484D', '#F2B33D', '#4FB7B3'];
  return (
    <g transform="translate(0 -16)">
      <path d={waving ? 'M-12 -3 L-20 -12 M12 -3 L21 7' : 'M-12 -3 L-21 7 M12 -3 L21 7'} stroke="#8FA3B8" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx={waving ? -21 : -22} cy={waving ? -13 : 8} r="3.4" fill={hand} />
      <circle cx="22" cy="8" r="3.4" fill={hand} />
      <rect x="-12" y="8" width="8" height="8" rx="3" fill="#10233A" />
      <rect x="4" y="8" width="8" height="8" rx="3" fill="#10233A" />
      <rect x="-14" y="-8" width="28" height="18" rx="6" fill={body} />
      <rect x="-3" y="-12" width="6" height="5" fill="#8FA3B8" />
      <rect x="-16" y="-34" width="32" height="24" rx="8" fill={head} />
      <rect x="-12" y="-30" width="24" height="16" rx="5" fill="#10233A" />
      <circle cx="-5" cy="-22" r="2.6" fill="#7FE9F0" />
      <circle cx="5" cy="-22" r="2.6" fill="#7FE9F0" />
      <path d="M0 -34 V-42" stroke="#8FA3B8" strokeWidth="2.5" />
      <circle cx="0" cy="-44" r="3" fill="#FFC93C" />
    </g>
  );
}

function Gear() {
  return (
    <g className="island__gear">
      <path
        d="M-4 -18h8l1.5 6 5 2 5.5-3.5 5.5 5.5-3.5 5.5 2 5 6 1.5v8l-6 1.5-2 5 3.5 5.5-5.5 5.5-5.5-3.5-5 2-1.5 6h-8l-1.5-6-5-2-5.5 3.5-5.5-5.5 3.5-5.5-2-5-6-1.5v-8l6-1.5 2-5-3.5-5.5 5.5-5.5 5.5 3.5 5-2z"
        fill="#8FA3B8"
        stroke="#3E5872"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle r="6" fill="#FFFFFF" stroke="#3E5872" strokeWidth="2.5" />
    </g>
  );
}

/** A street lamp of the Óratorony's square. */
function Lamp() {
  return (
    <g>
      <path d="M0 0 V-40" stroke="#3A2E6B" strokeWidth="4" strokeLinecap="round" />
      <path d="M-8 -40 H8 L5 -54 H-5 Z" fill="#FFE08A" stroke="#3A2E6B" strokeWidth="3" strokeLinejoin="round" />
      <path d="M-9 -54 L0 -60 L9 -54 Z" fill="#3A2E6B" />
    </g>
  );
}

/** A townsperson on the square, in a hat or a scarf. */
function Townsperson({ hat }: { hat: boolean }) {
  return (
    <g>
      <path d="M-9 0 V-18 C-9 -26 9 -26 9 -18 V0 Z" fill={hat ? '#2E86DE' : '#E8577D'} stroke="#10233A" strokeWidth="2.5" />
      <circle cy="-30" r="8" fill="#F6D2B5" stroke="#10233A" strokeWidth="2.5" />
      {hat ? <path d="M-10 -34 H10 M-6 -34 V-42 H6 V-34" fill="#10233A" stroke="#10233A" strokeWidth="3" /> : <path d="M-8 -22 H8" stroke="#F2B33D" strokeWidth="4" />}
    </g>
  );
}

/** Three paint pots on the Festőműhely's grass. */
function PaintPots() {
  return (
    <g>
      {['#E5484D', '#FFC93C', '#2E86DE'].map((c, i) => (
        <g key={c} transform={`translate(${(i - 1) * 22} ${i === 1 ? -4 : 0})`}>
          <path d="M-9 -18 H9 L7 0 H-7 Z" fill="#E9EEF4" stroke="#10233A" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="0" cy="-18" rx="9" ry="3" fill={c} stroke="#10233A" strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

/** A little ladybird walking in the grass, Pötty's friend. */
function Ladybird({ flip }: { flip: boolean }) {
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined}>
      <circle cx="13" cy="-9" r="6" fill="#10233A" />
      <path d="M-14 -2 C-14 -18 10 -18 10 -2 Z" fill="#D9485F" stroke="#10233A" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M-2 -16 V-2" stroke="#10233A" strokeWidth="2" />
      <circle cx="-8" cy="-8" r="2.4" fill="#10233A" />
      <circle cx="4" cy="-9" r="2.4" fill="#10233A" />
    </g>
  );
}

/** The Óratorony's own tower, standing in the square. */
function TowerLandmark() {
  return (
    <g>
      <ellipse cx="0" cy="4" rx="56" ry="11" fill="#A9C97C" />
      <rect x="-30" y="-130" width="60" height="134" rx="6" fill="#F6EBD3" stroke="#10233A" strokeWidth="4" />
      <path d="M-42 -128 L0 -182 L42 -128 Z" fill="#C8553D" stroke="#10233A" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="0" cy="-190" r="6" fill="#F2B33D" stroke="#10233A" strokeWidth="3" />
      <circle cx="0" cy="-92" r="22" fill="#FFFFFF" stroke="#10233A" strokeWidth="4" />
      <path d="M0 -92 V-108" stroke="#2E86DE" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M0 -92 L10 -92" stroke="#10233A" strokeWidth="5" strokeLinecap="round" />
      <rect x="-11" y="-146" width="22" height="15" rx="7" fill="#5B4B9A" stroke="#10233A" strokeWidth="3" />
      <path d="M-12 4 V-24 a12 12 0 0 1 24 0 V4 Z" fill="#8A5A3B" stroke="#10233A" strokeWidth="4" />
    </g>
  );
}

/** One of the island's creatures, its feet on its point; phones draw them a little smaller. The Óratorony's townsfolk and lamp stand still. */
function Critter({ world, at, k }: { world: IslandWorld; at: CritterSpot; k: number }) {
  const s = Math.max(k, 0.8);
  if (world === 'studio') {
    // Paint pots and a ladybird friend: they stand still, like the Óratorony's townsfolk.
    return (
      <g className="island__critter island__critter--still">
        <g transform={`translate(${at.x} ${at.y}) scale(${s})`}>{at.role === 2 ? <PaintPots /> : <Ladybird flip={at.role === 1} />}</g>
      </g>
    );
  }
  if (world === 'tower') {
    return (
      <g className="island__critter island__critter--still">
        <g transform={`translate(${at.x} ${at.y}) scale(${s})`}>{at.role === 2 ? <Lamp /> : <Townsperson hat={at.role === 0} />}</g>
      </g>
    );
  }
  const garden = world === 'garden';
  const motion = at.role === 2 && !garden ? 'still' : at.role === 2 ? 'sway' : garden ? 'breathe' : 'sway';
  const flip = at.role === 1 ? -1 : 1;
  return (
    <g className={`island__critter island__critter--${motion}${at.role === 1 ? ' island__critter--late' : ''}`}>
      <g transform={`translate(${at.x} ${at.y}) scale(${flip * s} ${s})`}>
        {garden ? at.role === 2 ? <Carrot /> : <Rabbit /> : at.role === 2 ? <Gear /> : <LittleRobot waving={at.role === 1} />}
      </g>
    </g>
  );
}

function Scene({ world, g }: { world: IslandWorld; g: Geometry }) {
  const c = COLORS[world];
  const robot = world === 'robot';
  const tower = world === 'tower';
  const turn = (on?: boolean) => (on ? `translate(${g.w} 0) scale(-1 1)` : undefined);
  return (
    <svg className="island__scene" aria-hidden="true" width={g.w} height={g.h} viewBox={`0 0 ${g.w} ${g.h}`}>
      {robot && (
        <defs>
          <pattern id="island-tiles" width={g.tile} height={g.tile} patternUnits="userSpaceOnUse">
            <rect width={g.tile} height={g.tile} fill="#C9D6E4" />
            <path d={`M${g.tile} 0 V${g.tile} M0 ${g.tile} H${g.tile}`} stroke="#B3C3D6" strokeWidth={g.tile / 20} />
            <circle cx={g.tile / 7} cy={g.tile / 7} r={g.tile / 30} fill="#AABBD0" />
          </pattern>
        </defs>
      )}
      <g transform={turn(g.flip)}>
        <g className="island__waves" fill="none" stroke={c.wave} strokeWidth={5 * Math.max(g.waveK, 0.8)} strokeLinecap="round">
          {g.waves.map((p, i) => (
            <path key={i} d={`M${p.x} ${p.y} q${20 * g.waveK} ${-10 * g.waveK} ${40 * g.waveK} 0 t${40 * g.waveK} 0`} />
          ))}
        </g>
        <g transform={turn(g.shoreMirror)}>
          <path d={g.shore} fill={c.sand} stroke={c.sand} strokeWidth={g.sand} strokeLinejoin="round" />
          <path d={g.shore} fill={c.ground} />
          {g.islet && (
            <>
              <path d={g.islet.shore} fill={c.sand} stroke={c.sand} strokeWidth={g.sand * 0.6} strokeLinejoin="round" />
              <path d={g.islet.shore} fill={c.islet} />
            </>
          )}
        </g>
        {g.meadows.map((m, i) => (
          <ellipse key={i} cx={m.x} cy={m.y} rx={m.rx} ry={m.ry} fill={c.meadow} />
        ))}
        {g.props.map((p, i) =>
          robot ? (
            <rect key={i} x={p.x - p.r} y={p.y - p.r * 0.8} width={p.r * 2} height={p.r * 1.6} rx={p.r * 0.15} fill={i % 2 ? '#E0A840' : '#C98A2B'} />
          ) : (
            <g key={i}>
              <rect x={p.x - p.r * 0.18} y={p.y + p.r * 0.4} width={p.r * 0.36} height={p.r * 1.2} fill="#7A5233" />
              <circle cx={p.x} cy={p.y} r={p.r} fill={i % 2 ? '#3D8F3F' : '#2F7D32'} />
            </g>
          )
        )}
        {world === 'studio' && g.w > 1000 && (
          <g transform={`translate(${g.meadows[0]?.x ?? g.w / 2} ${(g.meadows[0]?.y ?? 440) + 22}) scale(0.5)`}>
            <EaselLandmark />
          </g>
        )}
        {tower && g.w > 1000 && (
          <g transform={`translate(${g.meadows[0]?.x ?? g.w / 2} ${(g.meadows[0]?.y ?? 430) + 40}) scale(0.72)`}>
            <TowerLandmark />
          </g>
        )}
        {g.dots.map((p, i) =>
          robot ? (
            <BoltDot key={i} at={p} r={g.dotR * 1.6} />
          ) : (
            <circle key={i} cx={p.x} cy={p.y} r={g.dotR} fill={i % 2 ? '#FFC93C' : '#E8577D'} />
          )
        )}
        {g.critters.map((p, i) => (
          <Critter key={i} world={world} at={p} k={g.waveK} />
        ))}
        <g stroke={c.plank} strokeWidth={g.pier.plankW} strokeLinecap="round">
          {g.pier.planks.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <path d={g.pier.deck} stroke={c.deck} strokeWidth={g.pier.deckW} strokeLinecap="round" />
        <path d={g.walk} fill="none" stroke={c.path} strokeWidth={g.trailW} strokeLinecap="round" />
        <path className="island__trail" d={g.trail} pathLength={1} fill="none" stroke={c.path} strokeWidth={g.trailW} strokeLinecap="round" />
        <path className="island__dots" d={g.trail} fill="none" stroke={c.pathDots} strokeWidth={g.dotW} strokeLinecap="round" strokeDasharray={`0 ${g.dotGap}`} />
        <g className="island__boat">
          <g className="island__bob">
            {/* The child's own boat from the Kalandka map, the same in every world. */}
            <g transform={g.boat}>
              <BoatArt />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

const spotStyle = (at: Pt, i: number) => ({ left: at.x, top: at.y, '--d': `${FIRST_SPOT + i * SPOT_STEP}s` }) as CSSProperties;

function MoonIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24">
      <path d="M20 15A8 8 0 1 1 9 4a7 7 0 0 0 11 11z" fill="currentColor" />
    </svg>
  );
}

function StarIcon({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z" fill="#FFC93C" stroke="#C99A12" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** New: a four-pointed sparkle, dark on the sun-yellow badge. */
function SparkleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path d="M12 1.5 L14.4 9.6 L22.5 12 L14.4 14.4 L12 22.5 L9.6 14.4 L1.5 12 L9.6 9.6 Z" fill="#6b4800" />
    </svg>
  );
}

function DropIcon() {
  return (
    <svg aria-hidden="true" width="14" height="17" viewBox="0 0 12 15">
      <path d="M6 1 C8 5 11 7 11 10 a5 5 0 0 1 -10 0 C1 7 4 5 6 1Z" fill="currentColor" />
    </svg>
  );
}

/** The one badge on a place, a picture in a small round tag. */
function PlaceBadge({ badge }: { badge: Badge }) {
  return (
    <span className={`spot__badge spot__badge--pic spot__badge--${badge.kind}`} aria-hidden="true">
      {badge.kind === 'new' && <SparkleIcon />}
      {badge.kind === 'care' && <DropIcon />}
      {badge.kind === 'level' && (
        <>
          <StarIcon size={18} />
          {badge.level}
        </>
      )}
    </span>
  );
}

const REWARD_ICON: Record<Exclude<RewardBadgeKind, 'new'>, ReactNode> = {
  // a friendly face: someone came to visit
  visitor: (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.18" />
      <path d="M8.5 14.5c1 1.4 2.1 2 3.5 2s2.5-.6 3.5-2" />
      <path d="M9 9.5v.5M15 9.5v.5" />
    </svg>
  ),
  // a wrapped present: a visitor's gift is ready to give
  gift: (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
      <path d="M3 7h18v3H3z" />
      <path d="M11 7h2v14h-2z" fill="#7b4fc9" />
      <path d="M12 7c-1.5-3-5-3.5-5-1.5S10 7 12 7zM12 7c1.5-3 5-3.5 5-1.5S14 7 12 7z" />
    </svg>
  ),
  // a sprout: seeds to plant
  plant: (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M11 22v-9h2v9z" />
      <path d="M12 13C7 13 4 10 4 5c5 0 8 3 8 8z" />
      <path d="M12 11c0-4.5 3-7 8-7 0 4.5-3 7-8 7z" />
    </svg>
  ),
  // a pot: something to cook
  cook: (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 10h16v3a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z" />
      <path d="M2 10h20v2H2zM9 5c0-1 1-1 1-2M14 5c0-1 1-1 1-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  ),
  // a hammer: something to build
  build: (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 7l5-4 6 3-2 3-3-1-1 1z" />
      <path d="M10.5 9.5l2 2-8 8.5a1.5 1.5 0 0 1-2-2z" />
    </svg>
  )
};

/** The reward place's badge: one picture for what waits there. */
function RewardPlaceBadge({ badge }: { badge: RewardBadge }) {
  return (
    <span className={`spot__badge spot__badge--pic spot__badge--${badge.kind}`} aria-hidden="true">
      {badge.kind === 'new' ? <SparkleIcon /> : REWARD_ICON[badge.kind]}
    </span>
  );
}

const rewardLabel = (reward: RewardPlace) => `${reward.label} · ${reward.count} ${reward.unit}${reward.badge ? ` · ${reward.badge.text}` : ''}`;

/**
 * Vegyes kör's place: the trail's first stop, where the walk from the dock comes in, so it has no step number. A
 * sun-gold disc with a loop of three colours round a star (a round of the island's games), and a gold name tag. Until
 * the child has played enough of the island's games it sleeps like a locked game, its ring filling with each one.
 */
function MixSpot({ place, at, i }: { place: Place; at: Pt; i: number }) {
  const { locked } = place;
  return (
    <button
      type="button"
      className={`spot spot--mix${locked ? ' spot--locked' : ''}`}
      style={spotStyle(at, i)}
      onClick={locked ? locked.onTap : place.onOpen}
      aria-label={place.label}
      data-place={place.id}
    >
      {locked && (
        <span className="spot__badge spot__badge--pic spot__badge--sleep" aria-hidden="true">
          <MoonIcon />
        </span>
      )}
      <span className="spot__disc">
        {locked && <span className="spot__ring" style={{ '--p': Math.min(1, Math.max(0, locked.progress)) } as CSSProperties} aria-hidden="true" />}
        <span className="spot__art">{place.art}</span>
      </span>
      <span className="spot__name">{place.name}</span>
    </button>
  );
}

/** Vegyes kör's emblem: three arcs in the games' colours closing into one loop round the world's guide. */
export function MixArt({ guide, size = 104 }: { guide: GuideId; size?: number }) {
  const arc = (from: number, to: number) => {
    const p = (a: number) => `${48 + 40 * Math.cos((a * Math.PI) / 180)} ${48 + 40 * Math.sin((a * Math.PI) / 180)}`;
    return `M${p(from)} A40 40 0 0 1 ${p(to)}`;
  };
  return (
    <span className="mix-art" style={{ width: size, height: size }}>
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 96 96">
        <g fill="none" strokeWidth="8" strokeLinecap="round">
          <path d={arc(-78, 26)} stroke="#2E86DE" />
          <path d={arc(42, 146)} stroke="#D9741A" />
          <path d={arc(162, 266)} stroke="#2F7D32" />
        </g>
      </svg>
      <span className="mix-art__guide" aria-hidden="true">
        <GuideFigure guide={guide} mood="cheer" width={Math.round(size * 0.58)} />
      </span>
    </span>
  );
}

function IslandSpot({ place, at, i, step, chosen, landed }: { place: Place; at: Pt; i: number; step: number; chosen: boolean; landed: Return | null }) {
  const { locked, badge, soon } = place;
  const label = !locked && !soon && badge ? `${place.label} · ${badge.text}` : place.label;
  return (
    <button
      type="button"
      className={`spot${locked || soon ? ' spot--locked' : ''}${soon ? ' spot--soon' : ''}${place.start ? ' spot--start' : ''}${chosen ? ' is-chosen' : ''}${landed ? ' is-landing' : ''}`}
      style={spotStyle(at, i)}
      onClick={locked ? locked.onTap : soon ?? place.onOpen}
      aria-label={label}
      data-place={place.id}
    >
      {soon ? (
        <span className="spot__badge spot__badge--soon" aria-hidden="true">
          Hamarosan
        </span>
      ) : locked ? (
        <span className="spot__badge spot__badge--pic spot__badge--sleep" aria-hidden="true">
          <MoonIcon />
        </span>
      ) : (
        badge && <PlaceBadge badge={badge} />
      )}
      <span className="spot__disc">
        {locked && <span className="spot__ring" style={{ '--p': Math.min(1, Math.max(0, locked.progress)) } as CSSProperties} aria-hidden="true" />}
        {landed?.solved && <DoneTick />}
        <span className="spot__art">{place.art}</span>
      </span>
      <span className="spot__name">
        <span className="spot__step" aria-hidden="true">
          {step}
        </span>
        {place.name}
      </span>
    </button>
  );
}

function RewardSpot({ reward, at, i, chosen, landed }: { reward: RewardPlace; at: Pt; i: number; chosen: boolean; landed: boolean }) {
  return (
    <button
      type="button"
      className={`spot spot--reward${chosen ? ' is-chosen' : ''}${landed ? ' is-landing' : ''}`}
      style={spotStyle(at, i)}
      onClick={reward.onClick}
      aria-label={rewardLabel(reward)}
      data-place={reward.id}
    >
      {reward.badge && <RewardPlaceBadge badge={reward.badge} />}
      <span className="spot__disc">
        <span className="spot__art">{reward.art}</span>
        <span className="spot__count" aria-hidden="true">
          {reward.icon}
          {reward.count}
        </span>
      </span>
      <span className="spot__name">{reward.name}</span>
    </button>
  );
}

function BookSpot({ book, at, i }: { book: BookPlace; at: Pt; i: number }) {
  return (
    <button type="button" className="spot spot--book" style={spotStyle(at, i)} onClick={book.onOpen} aria-label={`Matricáim · ${book.count} matrica`} data-place="album">
      <span className="spot__disc">
        <span className="spot__art">
          <StickerBookArt />
        </span>
        <span className="spot__count" aria-hidden="true">
          {book.count}
        </span>
      </span>
      <span className="spot__name">Matricáim</span>
    </button>
  );
}

/**
 * The bar under the island on a phone: the way back to the map, then Kincseim (the reward place and the sticker album), so the island holds the games alone.
 * Each keeps its own `data-place` and picture window, so its door opens out of it as on the island.
 */
export function RewardDock({ reward, book, onMap }: { reward: RewardPlace; book: BookPlace; onMap: () => void }) {
  return (
    <nav className="reward-dock" aria-label="Térkép és Kincseim">
      <button type="button" className="dock-item dock-item--map" onClick={onMap} aria-label="Térkép: másik világ választása">
        <span className="spot__disc">
          <MiniMap size={40} />
        </span>
        <span className="dock-item__text">
          <span className="dock-item__name">Térkép</span>
        </span>
      </button>
      <button type="button" className="dock-item dock-item--reward" onClick={reward.onClick} aria-label={rewardLabel(reward)} data-place={reward.id}>
        {reward.badge && <RewardPlaceBadge badge={reward.badge} />}
        <span className="spot__disc">
          <span className="spot__art">{reward.art}</span>
        </span>
        <span className="dock-item__text">
          <span className="dock-item__name">{reward.name}</span>
          <span className="dock-item__count" aria-hidden="true">
            {reward.icon}
            {reward.count}
          </span>
        </span>
      </button>
      <button type="button" className="dock-item dock-item--book" onClick={book.onOpen} aria-label={`Matricáim · ${book.count} matrica`} data-place="album">
        <span className="spot__disc">
          <span className="spot__art">
            <StickerBookArt />
          </span>
        </span>
        <span className="dock-item__text">
          <span className="dock-item__name">Matricáim</span>
          <span className="dock-item__count" aria-hidden="true">
            {book.count}
          </span>
        </span>
      </button>
    </nav>
  );
}

/**
 * The island with its places: the games in trail order, then the reward, and the sticker album beside the trail. `leaving` plays the way out to the map,
 * `opening` names the place whose game is opening, and `back` draws the island as it was when the child comes back from a game.
 */
export function Island({
  world,
  places,
  mix,
  reward,
  book,
  leaving,
  opening,
  back,
  timer
}: {
  world: IslandWorld;
  places: Place[];
  /** Vegyes kör, drawn apart from the trail's places (see MixSpot). */
  mix?: Place;
  reward: RewardPlace;
  book: BookPlace;
  leaving: boolean;
  opening: string | null;
  back: Return | null;
  /** Today's play-time sign, planted where the island keeps room for it. */
  timer?: ReactNode;
}) {
  const form = useForm();
  const extra = useWideStage();
  const g = form === 'tablet' ? widen(GEOMETRY[world].tablet, extra) : GEOMETRY[world][form];
  const phone = form !== 'tablet';
  // The trail's stops; the tablet's last spot is the reward's, on Kincseim.
  const route = phone ? g.spots : g.spots.slice(0, -1);
  const last = g.spots.length - 1;
  /** Vegyes kör takes the trail's first stop; the games follow it. */
  const first = mix ? 1 : 0;
  const board = useRef<HTMLDivElement>(null);
  const landed = back?.landed ? back : null;

  // The place the child came back to takes the focus once it has landed, so the next tap or Tab starts there.
  useEffect(() => {
    // On a phone the reward place sits in the dock under the island, so look in the whole screen.
    if (landed) (board.current?.closest('.screen') ?? board.current)?.querySelector<HTMLElement>(`[data-place="${landed.id}"]`)?.focus({ preventScroll: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Focus moves once per place landed on, not on every new back object.
  }, [landed?.id]);

  const state = `${leaving ? ' is-leaving' : ''}${opening ? ' is-opening' : ''}${back ? ' is-back' : ''}`;
  return (
    <div className={`island island--${world} island--${form}${g.flip ? ' island--flip' : ''}${state}`}>
      <FitBox width={g.w} height={g.h} className="island__fit">
        <div className="island__board" ref={board} style={{ width: g.w, height: g.h }}>
          <Scene world={world} g={g} />
          {mix && <MixSpot place={mix} at={route[0]} i={0} />}
          {places.slice(0, route.length - first).map((p, i) => (
            <IslandSpot key={p.id} place={p} at={route[i + first]} i={i + first} step={i + 1} chosen={opening === p.id} landed={landed?.id === p.id ? landed : null} />
          ))}
          {g.islet && (
            <div className="island__sign" style={{ left: g.islet.sign.x, top: g.islet.sign.y }} aria-hidden="true">
              Kincseim
            </div>
          )}
          {!phone && (
            <>
              <RewardSpot reward={reward} at={g.spots[last]} i={last} chosen={opening !== null && opening === reward.id} landed={landed !== null && landed.id === reward.id} />
              <BookSpot book={book} at={g.book} i={last} />
            </>
          )}
          {timer && (
            <div className="island__timer" style={{ left: g.timer.x, top: g.timer.y, '--s': g.timer.scale, '--d': `${FIRST_SPOT + (last + 1) * SPOT_STEP}s` } as CSSProperties}>
              {timer}
            </div>
          )}
        </div>
      </FitBox>
    </div>
  );
}

/** The way back to the map: the island plays its leaving motion first, unless motion is turned down. */
export function useLeave(onLeave: () => void): [boolean, () => void] {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    []
  );
  const leave = () => {
    if (leaving) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onLeave();
      return;
    }
    setLeaving(true);
    timer.current = window.setTimeout(onLeave, LEAVE_MS);
  };
  return [leaving, leave];
}

/**
 * The way into a game: the place hops and its door opens, then `open` runs. Further taps wait until the game is open.
 * With motion turned down the game opens at once.
 */
export function useEnter(): [string | null, (id: string, open: () => void) => void] {
  const [opening, setOpening] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    []
  );
  const enter = (id: string, open: () => void) => {
    if (opening) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      open();
      return;
    }
    setOpening(id);
    timer.current = window.setTimeout(open, ENTER_MS);
  };
  return [opening, enter];
}
