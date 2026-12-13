// The Képtár's outlines: six themes, each a room of the gallery wall, six pictures each. Every picture comes in two
// versions: a few big parts (a five-year-old's) and the same picture with more, smaller parts added on top (a
// seven-year-old's). Shapes sit in a 200 × 200 box; later parts lie over earlier ones, so a part added for the
// harder version is drawn after the parts it sits on.

export interface PictureRegion {
  /** As Pötty says it when tapped: "a vitorla". */
  name: string;
  /** The shape in the picture's 200 × 200 box. */
  d: string;
}

export type ThemeId = 'sea' | 'garden' | 'forest' | 'sky' | 'animals' | 'tales';

export interface Subject {
  id: string;
  name: string;
  theme: ThemeId;
  /** The easy version's parts. */
  few: PictureRegion[];
  /** The parts the harder version adds, over the easy one's. */
  more: PictureRegion[];
}

const r = (name: string, d: string): PictureRegion => ({ name, d });

/** A circle as a path. */
const C = (cx: number, cy: number, rad: number) => `M${cx - rad} ${cy} a${rad} ${rad} 0 1 0 ${2 * rad} 0 a${rad} ${rad} 0 1 0 ${-2 * rad} 0 Z`;
/** An ellipse as a path. */
const E = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;
/** A rectangle as a path. */
const R = (x: number, y: number, w: number, h: number) => `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
/** A five-pointed star as a path. */
const S = (cx: number, cy: number, rad: number) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? rad * 0.45 : rad;
    return `${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join(' L')} Z`;
};
/** A small cloud whose left end starts at (x, y). */
const cloud = (x: number, y: number) => `M${x} ${y} c0 -10 14 -14 20 -7 c4 -10 22 -8 24 3 c10 0 10 14 0 14 H${x + 4} c-6 0 -8 -6 -4 -10 Z`;
/** A big cloud whose left end starts at (x, y). */
const bigCloud = (x: number, y: number) => `M${x} ${y} c0 -14 18 -18 26 -10 c6 -12 28 -10 30 4 c12 0 14 18 0 18 H${x + 6} c-8 0 -10 -8 -6 -12 Z`;
/** A flying bird, wings spread from x, 32 wide. */
const bird = (x: number, y: number) => `M${x} ${y} Q${x + 8} ${y - 8} ${x + 16} ${y} Q${x + 24} ${y - 8} ${x + 32} ${y} Q${x + 24} ${y - 4} ${x + 16} ${y + 4} Q${x + 8} ${y - 4} ${x} ${y} Z`;
/** A shell lying on the sand, from x, 26 wide. */
const shell = (x: number, y: number) => `M${x} ${y} C${x} ${y - 16} ${x + 26} ${y - 16} ${x + 26} ${y} Z`;
const SKY_ALL = R(0, 0, 200, 200);

export const THEMES: { id: ThemeId; name: string; room: string; color: string }[] = [
  { id: 'sea', name: 'Tenger', room: 'Tenger-terem', color: '#2E86DE' },
  { id: 'garden', name: 'Kert', room: 'Kert-terem', color: '#3D8F3F' },
  { id: 'forest', name: 'Erdő', room: 'Erdő-terem', color: '#8A5A3B' },
  { id: 'sky', name: 'Égbolt', room: 'Égbolt-terem', color: '#FFC93C' },
  { id: 'animals', name: 'Állatok', room: 'Állat-terem', color: '#F08A24' },
  { id: 'tales', name: 'Mesék', room: 'Mese-terem', color: '#7A4FB5' }
];

/**
 * Every picture. The easy versions of boat, house, flower, fish, balloon, butterfly, mushroom and rocket are the
 * Képtár's first eight pictures, part for part: saved colours carry over by their ids. Never reorder their parts.
 */
export const SUBJECTS: Subject[] = [
  // ---------- Tenger ----------
  {
    id: 'boat',
    name: 'Vitorlás',
    theme: 'sea',
    few: [
      r('az ég', 'M0 0 H200 V130 H0 Z'),
      r('a nap', 'M170 32 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0'),
      r('a nagy vitorla', 'M98 24 V112 H40 Z'),
      r('a kis vitorla', 'M106 40 V112 H150 Z'),
      r('a hajó', 'M30 120 H170 L150 150 H50 Z'),
      r('a víz', 'M0 140 Q25 130 50 140 T100 140 T150 140 T200 140 V200 H0 Z')
    ],
    more: [
      r('a felhő', cloud(20, 54)),
      r('a zászló', 'M98 4 L120 11 L98 18 Z'),
      r('a hajó csíkja', 'M36 126 H164 L160 134 H40 Z'),
      r('a kis hal', 'M60 176 c10 -12 30 -12 38 0 c-8 12 -28 12 -38 0 Z M98 176 l11 -8 v16 Z')
    ]
  },
  {
    id: 'fish',
    name: 'Halacska',
    theme: 'sea',
    few: [
      r('a víz', 'M0 0 H200 V200 H0 Z'),
      r('a hal teste', 'M30 100 C50 56 120 56 140 100 C120 144 50 144 30 100 Z'),
      r('a farka', 'M138 100 L180 70 V130 Z'),
      r('az uszonya', 'M70 70 C80 50 100 50 110 66 Z'),
      r('a nagy buborék', 'M60 34 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'),
      r('a kis buborék', 'M40 14 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0'),
      r('a homok', 'M0 176 Q50 164 100 176 T200 176 V200 H0 Z')
    ],
    more: [
      r('a hal csíkja', 'M86 64 C96 80 96 120 86 136 C100 134 108 120 108 100 C108 80 100 66 86 64 Z'),
      r('a szeme', C(52, 94, 7)),
      r('a hínár', 'M14 180 C4 150 24 140 14 110 C28 130 24 150 28 180 Z'),
      r('a kagyló', shell(150, 192))
    ]
  },
  {
    id: 'crab',
    name: 'Rák',
    theme: 'sea',
    few: [
      r('a víz', R(0, 0, 200, 150)),
      r('a homok', 'M0 150 Q100 132 200 150 V200 H0 Z'),
      r('a teste', E(100, 120, 52, 32)),
      r('a bal ollója', C(40, 70, 16)),
      r('a jobb ollója', C(160, 70, 16)),
      r('a bal szeme', C(84, 80, 9)),
      r('a jobb szeme', C(116, 80, 9))
    ],
    more: [
      r('a bal lába', 'M52 128 L24 150 L30 158 L58 140 Z'),
      r('a jobb lába', 'M148 128 L176 150 L170 158 L142 140 Z'),
      r('a kagyló', shell(150, 190)),
      r('a buborék', C(150, 30, 10)),
      r('a kis buborék', C(168, 12, 6))
    ]
  },
  {
    id: 'whale',
    name: 'Bálna',
    theme: 'sea',
    few: [
      r('az ég', R(0, 0, 200, 110)),
      r('a tenger', 'M0 110 Q50 100 100 110 T200 110 V200 H0 Z'),
      r('a bálna', 'M24 120 C24 76 150 70 168 112 L190 92 V146 L168 130 C150 170 24 168 24 120 Z'),
      r('a bálna hasa', 'M34 136 C60 160 130 160 156 134 C130 148 60 150 34 136 Z'),
      r('a nap', C(36, 34, 16))
    ],
    more: [
      r('a vízsugár', 'M88 74 C80 50 92 40 96 58 C100 40 112 50 104 74 Z'),
      r('a szeme', C(60, 110, 6)),
      r('a felhő', cloud(120, 40)),
      r('a sirály', bird(140, 70)),
      r('a hullám', 'M0 180 Q25 170 50 180 T100 180 T150 180 T200 180 V200 H0 Z')
    ]
  },
  {
    id: 'starfish',
    name: 'Tengeri csillag',
    theme: 'sea',
    few: [
      r('a víz', SKY_ALL),
      r('a homok', 'M0 182 Q50 172 100 182 T200 182 V200 H0 Z'),
      r('a csillag', 'M100 30 L118 80 L172 82 L130 114 L146 166 L100 136 L54 166 L70 114 L28 82 L82 80 Z'),
      r('a csillag közepe', C(100, 104, 14)),
      r('a buborék', C(40, 40, 10))
    ],
    more: [
      r('a pöttyök', `${C(100, 60, 5)} ${C(140, 90, 5)} ${C(124, 138, 5)} ${C(76, 138, 5)} ${C(60, 90, 5)}`),
      r('a kis buborék', C(24, 18, 6)),
      r('a kagyló', shell(150, 198)),
      r('a hínár', 'M176 182 C168 150 186 140 178 110 C192 130 188 150 190 182 Z')
    ]
  },
  {
    id: 'lighthouse',
    name: 'Világítótorony',
    theme: 'sea',
    few: [
      r('az ég', R(0, 0, 200, 150)),
      r('a tenger', 'M0 150 Q50 140 100 150 T200 150 V200 H0 Z'),
      r('a szikla', 'M40 172 C50 142 150 142 160 172 Z'),
      r('a torony', 'M80 152 L88 60 H112 L120 152 Z'),
      r('a lámpa', R(86, 38, 28, 22)),
      r('a torony teteje', 'M82 38 L100 16 L118 38 Z')
    ],
    more: [
      r('az alsó csík', 'M83 118 H117 L118 130 H82 Z'),
      r('a felső csík', 'M85 84 H115 L116 96 H84 Z'),
      r('az ajtó', 'M94 152 V138 Q100 130 106 138 V152 Z'),
      r('a fénysugár', 'M114 42 L172 26 V62 Z'),
      r('a sirály', bird(24, 64))
    ]
  },
  // ---------- Kert ----------
  {
    id: 'flower',
    name: 'Virág',
    theme: 'garden',
    few: [
      r('a szirmok', 'M100 20 C120 20 124 44 112 56 C130 46 152 58 146 78 C142 96 120 96 112 88 C122 104 112 126 94 122 C76 118 78 96 86 88 C74 98 52 94 52 76 C52 56 74 48 88 56 C76 42 80 20 100 20 Z'),
      r('a virág közepe', 'M100 72 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0'),
      r('a szár', 'M96 120 H104 V170 H96 Z'),
      r('a bal levél', 'M96 150 C80 130 56 136 54 146 C66 156 84 156 96 150 Z'),
      r('a jobb levél', 'M104 140 C120 120 144 126 146 136 C134 146 116 146 104 140 Z'),
      r('a cserép', 'M66 166 H134 L124 198 H76 Z')
    ],
    more: [
      r('a nap', C(170, 30, 16)),
      r('a felhő', cloud(10, 36)),
      r('a méhecske', E(36, 104, 12, 8)),
      r('a katica', C(134, 132, 7)),
      r('a cserép csíkja', 'M70 176 H130 L128 184 H72 Z')
    ]
  },
  {
    id: 'butterfly',
    name: 'Pillangó',
    theme: 'garden',
    few: [
      r('a bal felső szárny', 'M96 90 C70 30 20 30 24 70 C28 96 70 100 96 94 Z'),
      r('a jobb felső szárny', 'M104 90 C130 30 180 30 176 70 C172 96 130 100 104 94 Z'),
      r('a bal alsó szárny', 'M96 102 C70 104 40 120 48 150 C58 172 90 148 96 112 Z'),
      r('a jobb alsó szárny', 'M104 102 C130 104 160 120 152 150 C142 172 110 148 104 112 Z'),
      r('a teste', 'M100 60 C108 60 108 70 106 84 L104 150 C102 158 98 158 96 150 L94 84 C92 70 92 60 100 60 Z'),
      r('a fű', 'M0 180 H200 V200 H0 Z')
    ],
    more: [
      r('a feje', C(100, 52, 10)),
      r('a bal pötty', C(56, 66, 10)),
      r('a jobb pötty', C(144, 66, 10)),
      r('a bal alsó pötty', C(68, 134, 7)),
      r('a jobb alsó pötty', C(132, 134, 7)),
      r('a virág', C(30, 188, 8))
    ]
  },
  {
    id: 'house',
    name: 'Házikó',
    theme: 'garden',
    few: [
      r('a fal', 'M40 90 H160 V180 H40 Z'),
      r('a tető', 'M28 92 L100 30 L172 92 Z'),
      r('a kémény', 'M130 40 H148 V70 L130 56 Z'),
      r('az ajtó', 'M88 128 H112 V180 H88 Z'),
      r('a bal ablak', 'M52 106 H78 V132 H52 Z'),
      r('a jobb ablak', 'M122 106 H148 V132 H122 Z'),
      r('a fű', 'M0 180 H200 V200 H0 Z')
    ],
    more: [
      r('a nap', C(30, 28, 16)),
      r('a felhő', cloud(144, 22)),
      r('a padlásablak', C(100, 68, 10)),
      r('a kerítés', `${R(0, 160, 34, 20)} ${R(166, 160, 34, 20)}`),
      r('a virágok', `${C(20, 190, 6)} ${C(180, 190, 6)}`)
    ]
  },
  {
    id: 'snail',
    name: 'Csiga',
    theme: 'garden',
    few: [
      r('az ég', R(0, 0, 200, 170)),
      r('a fű', R(0, 170, 200, 30)),
      r('a csiga teste', 'M24 168 C24 152 40 150 60 150 H146 C146 124 152 104 166 104 C180 104 182 122 174 136 L172 168 Z'),
      r('a csigaház', C(92, 112, 44)),
      r('a nap', C(30, 32, 16))
    ],
    more: [
      r('a csigavonal', C(92, 112, 22)),
      r('a bal szarva', C(154, 90, 7)),
      r('a jobb szarva', C(178, 92, 7)),
      r('a szeme', C(166, 120, 6)),
      r('a levél', 'M110 196 C120 176 150 176 160 190 C140 200 120 200 110 196 Z')
    ]
  },
  {
    id: 'ladybug',
    name: 'Katica',
    theme: 'garden',
    few: [
      r('az ég', SKY_ALL),
      r('a levél', 'M20 170 C40 60 160 40 186 30 C170 120 110 190 20 170 Z'),
      r('a katica feje', C(100, 64, 18)),
      r('a bal szárny', 'M100 76 C60 76 52 120 64 140 C76 156 96 160 100 160 Z'),
      r('a jobb szárny', 'M100 76 C140 76 148 120 136 140 C124 156 104 160 100 160 Z')
    ],
    more: [
      r('a bal felső pötty', C(80, 100, 8)),
      r('a bal alsó pötty', C(82, 134, 8)),
      r('a jobb felső pötty', C(120, 100, 8)),
      r('a jobb alsó pötty', C(118, 134, 8)),
      r('a bal szeme', C(93, 60, 6)),
      r('a jobb szeme', C(107, 60, 6))
    ]
  },
  {
    id: 'tulips',
    name: 'Tulipánok',
    theme: 'garden',
    few: [
      r('az ég', R(0, 0, 200, 160)),
      r('a fű', R(0, 160, 200, 40)),
      r('a szárak', `${R(53, 112, 6, 58)} ${R(97, 92, 6, 78)} ${R(141, 112, 6, 58)}`),
      r('a bal tulipán', 'M40 70 L48 90 L56 70 L64 90 L72 70 V100 C72 118 40 118 40 100 Z'),
      r('a középső tulipán', 'M84 50 L92 70 L100 50 L108 70 L116 50 V80 C116 98 84 98 84 80 Z'),
      r('a jobb tulipán', 'M128 70 L136 90 L144 70 L152 90 L160 70 V100 C160 118 128 118 128 100 Z')
    ],
    more: [
      r('a bal levél', 'M54 160 C40 140 30 140 24 150 C34 160 44 162 54 160 Z'),
      r('a jobb levél', 'M146 160 C160 140 170 140 176 150 C166 160 156 162 146 160 Z'),
      r('a nap', C(172, 28, 16)),
      r('a felhő', cloud(12, 30)),
      r('a lepke', 'M90 20 C80 6 70 14 76 24 C70 34 82 38 90 28 Z M94 20 C104 6 114 14 108 24 C114 34 102 38 94 28 Z')
    ]
  },
  // ---------- Erdő ----------
  {
    id: 'mushroom',
    name: 'Gomba',
    theme: 'forest',
    few: [
      r('a kalapja', 'M24 100 C24 40 176 40 176 100 Z'),
      r('a nagy pötty', 'M80 70 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'),
      r('a kis pötty', 'M128 64 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0'),
      r('a tönkje', 'M76 100 H124 L128 172 H72 Z'),
      r('a fű', 'M0 172 H200 V200 H0 Z'),
      r('a csiga háza', 'M164 160 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0')
    ],
    more: [
      r('a harmadik pötty', C(52, 86, 8)),
      r('a negyedik pötty', C(152, 86, 7)),
      r('a gomba ajtaja', 'M90 172 V150 Q100 138 110 150 V172 Z'),
      r('a gomba ablaka', C(100, 122, 7)),
      r('a nap', C(30, 28, 14))
    ]
  },
  {
    id: 'owl',
    name: 'Bagoly',
    theme: 'forest',
    few: [
      r('az ég', SKY_ALL),
      r('az ág', R(10, 172, 180, 16)),
      r('a bagoly teste', 'M100 40 C150 40 160 100 150 150 C140 182 60 182 50 150 C40 100 50 40 100 40 Z'),
      r('a bal szeme', C(78, 90, 18)),
      r('a jobb szeme', C(122, 90, 18)),
      r('a csőre', 'M92 108 H108 L100 122 Z')
    ],
    more: [
      r('a pocakja', 'M100 126 C124 126 128 164 100 170 C72 164 76 126 100 126 Z'),
      r('a bal füle', 'M60 56 L56 30 L82 46 Z'),
      r('a jobb füle', 'M140 56 L144 30 L118 46 Z'),
      r('a bal pupilla', C(80, 92, 8)),
      r('a jobb pupilla', C(120, 92, 8)),
      r('a hold', C(170, 30, 14))
    ]
  },
  {
    id: 'hedgehog',
    name: 'Sün',
    theme: 'forest',
    few: [
      r('az ég', R(0, 0, 200, 150)),
      r('a fű', R(0, 150, 200, 50)),
      r('a tüskék', 'M30 150 L36 120 L48 128 L52 98 L66 110 L76 84 L88 100 L102 80 L112 98 L126 86 L132 108 L146 104 L144 128 L158 132 L150 150 Z'),
      r('a sün feje', 'M140 150 C140 120 160 112 186 140 C176 150 160 154 140 150 Z'),
      r('az alma', C(70, 162, 14))
    ],
    more: [
      r('az orra', C(186, 140, 6)),
      r('a szeme', C(160, 132, 6)),
      r('az alma levele', 'M70 148 C76 136 88 136 90 142 C84 148 76 150 70 148 Z'),
      r('a nap', C(30, 30, 16)),
      r('a gomba', shell(150, 188))
    ]
  },
  {
    id: 'tree',
    name: 'Almafa',
    theme: 'forest',
    few: [
      r('az ég', R(0, 0, 200, 170)),
      r('a fű', R(0, 170, 200, 30)),
      r('a törzs', 'M88 180 V110 H112 V180 Z'),
      r('a lombja', 'M100 20 C150 20 170 60 160 90 C170 120 130 140 100 128 C70 140 30 120 40 90 C30 60 50 20 100 20 Z'),
      r('a nap', C(176, 24, 14))
    ],
    more: [
      r('az első alma', C(70, 70, 9)),
      r('a második alma', C(124, 56, 9)),
      r('a harmadik alma', C(130, 104, 9)),
      r('a negyedik alma', C(84, 108, 9)),
      r('az odú', E(100, 152, 7, 10)),
      r('a gomba', shell(150, 194))
    ]
  },
  {
    id: 'fox',
    name: 'Róka',
    theme: 'forest',
    few: [
      r('az ég', SKY_ALL),
      r('a fű', R(0, 176, 200, 24)),
      r('a bal füle', 'M44 62 L40 20 L80 52 Z'),
      r('a jobb füle', 'M156 62 L160 20 L120 52 Z'),
      r('a róka feje', 'M40 60 L100 170 L160 60 C140 50 60 50 40 60 Z'),
      r('az orra', C(100, 160, 10))
    ],
    more: [
      r('a bal pofija', 'M56 80 C70 110 90 130 100 150 C80 144 60 120 56 80 Z'),
      r('a jobb pofija', 'M144 80 C130 110 110 130 100 150 C120 144 140 120 144 80 Z'),
      r('a bal szeme', C(78, 92, 7)),
      r('a jobb szeme', C(122, 92, 7)),
      r('a bal belső fül', 'M50 54 L48 32 L70 50 Z'),
      r('a jobb belső fül', 'M150 54 L152 32 L130 50 Z')
    ]
  },
  {
    id: 'tent',
    name: 'Sátor',
    theme: 'forest',
    few: [
      r('az ég', R(0, 0, 200, 160)),
      r('a fű', R(0, 160, 200, 40)),
      r('a sátor', 'M30 160 L100 50 L170 160 Z'),
      r('a bejárat', 'M80 160 L100 110 L120 160 Z'),
      r('a hold', C(160, 34, 16)),
      r('a tábortűz', 'M150 184 C140 168 156 158 160 148 C164 158 180 168 170 184 Z')
    ],
    more: [
      r('a zászló', 'M98 52 V24 L120 31 L102 38 V52 Z'),
      r('az első csillag', S(40, 30, 10)),
      r('a második csillag', S(76, 18, 8)),
      r('a fenyőfa', 'M0 160 L14 108 L28 160 Z'),
      r('a farakás', R(140, 184, 40, 10))
    ]
  },
  // ---------- Égbolt ----------
  {
    id: 'balloon',
    name: 'Hőlégballon',
    theme: 'sky',
    few: [
      r('az ég', 'M0 0 H200 V200 H0 Z'),
      r('a ballon', 'M100 14 C150 14 164 60 150 90 C140 110 116 124 100 128 C84 124 60 110 50 90 C36 60 50 14 100 14 Z'),
      r('a csík', 'M86 16 C78 50 80 100 94 127 H106 C120 100 122 50 114 16 C106 14 94 14 86 16 Z'),
      r('a kosár', 'M84 150 H116 V176 H84 Z'),
      r('a felhő', 'M20 170 c0 -14 18 -18 26 -10 c6 -12 28 -10 30 4 c12 0 14 18 0 18 H26 c-8 0 -10 -8 -6 -12 Z'),
      r('a nap', 'M172 30 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0')
    ],
    more: [
      r('a kosár csíkja', R(84, 158, 32, 7)),
      r('a homokzsák', R(68, 154, 12, 16)),
      r('a második felhő', cloud(130, 124)),
      r('a madár', bird(14, 44))
    ]
  },
  {
    id: 'rocket',
    name: 'Rakéta',
    theme: 'sky',
    few: [
      r('az ég', 'M0 0 H200 V200 H0 Z'),
      r('a rakéta teste', 'M80 60 C80 40 90 24 100 14 C110 24 120 40 120 60 V140 H80 Z'),
      r('az ablak', 'M100 76 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'),
      r('a bal szárny', 'M80 110 L56 150 H80 Z'),
      r('a jobb szárny', 'M120 110 L144 150 H120 Z'),
      r('a láng', 'M84 142 H116 C114 160 106 176 100 186 C94 176 86 160 84 142 Z'),
      r('a csillag', 'M40 40 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1 Z')
    ],
    more: [
      r('a kis ablak', C(100, 108, 7)),
      r('a bolygó', C(160, 50, 18)),
      r('a második csillag', S(162, 160, 10)),
      r('a hold', C(36, 150, 14))
    ]
  },
  {
    id: 'kite',
    name: 'Sárkány',
    theme: 'sky',
    few: [
      r('az ég', SKY_ALL),
      r('a fű', R(0, 184, 200, 16)),
      r('a felhő', bigCloud(14, 160)),
      r('a nap', C(170, 30, 16)),
      r('a sárkány', 'M100 20 L150 80 L100 150 L50 80 Z')
    ],
    more: [
      r('a bal felső negyed', 'M100 20 L100 80 L50 80 Z'),
      r('a jobb alsó negyed', 'M100 80 L150 80 L100 150 Z'),
      r('a sárkány farka', 'M98 150 C108 160 88 170 98 182 L104 180 C94 170 114 160 104 150 Z'),
      r('a masni', 'M100 166 L86 158 V174 Z M100 166 L114 158 V174 Z'),
      r('a madár', bird(150, 110))
    ]
  },
  {
    id: 'rainbow',
    name: 'Szivárvány',
    theme: 'sky',
    few: [
      r('az ég', SKY_ALL),
      r('a külső ív', 'M20 150 A80 80 0 0 1 180 150 H164 A64 64 0 0 0 36 150 Z'),
      r('a középső ív', 'M36 150 A64 64 0 0 1 164 150 H148 A48 48 0 0 0 52 150 Z'),
      r('a belső ív', 'M52 150 A48 48 0 0 1 148 150 H132 A32 32 0 0 0 68 150 Z'),
      r('a bal felhő', bigCloud(4, 160)),
      r('a jobb felhő', bigCloud(126, 160))
    ],
    more: [
      r('a legbelső ív', 'M68 150 A32 32 0 0 1 132 150 H120 A20 20 0 0 0 80 150 Z'),
      r('a nap', C(172, 30, 14)),
      r('a kis felhő', cloud(84, 34)),
      r('a madár', bird(16, 44)),
      r('a fű', R(0, 182, 200, 18))
    ]
  },
  {
    id: 'night',
    name: 'Éjszaka',
    theme: 'sky',
    few: [
      r('az ég', SKY_ALL),
      r('a hold', C(80, 86, 40)),
      r('a nagy csillag', S(160, 50, 18)),
      r('a kis csillag', S(156, 124, 12)),
      r('a felhő', bigCloud(40, 134)),
      r('a házak', 'M0 200 V170 L24 150 L48 170 H60 V160 H92 V176 H120 L144 156 L168 176 H200 V200 Z')
    ],
    more: [
      r('a hold foltjai', `${C(66, 72, 7)} ${C(94, 100, 6)}`),
      r('a harmadik csillag', S(30, 26, 10)),
      r('a negyedik csillag', S(184, 96, 9)),
      r('az ablak', R(70, 178, 12, 12)),
      r('az ajtó', R(150, 182, 14, 18))
    ]
  },
  {
    id: 'plane',
    name: 'Repülő',
    theme: 'sky',
    few: [
      r('az ég', SKY_ALL),
      r('a repülő farka', 'M30 100 L20 60 H40 L60 82 Z'),
      r('a repülő teste', 'M30 100 C30 84 50 80 70 80 H160 C176 80 186 92 186 100 C186 108 176 116 160 116 H50 C38 116 30 110 30 100 Z'),
      r('a szárnya', 'M90 100 L120 100 L100 150 H82 Z'),
      r('a felhő', bigCloud(14, 170)),
      r('a nap', C(170, 30, 14))
    ],
    more: [
      r('az első ablak', C(150, 94, 6)),
      r('a második ablak', C(130, 94, 6)),
      r('a harmadik ablak', C(110, 94, 6)),
      r('a felső szárny', 'M96 80 L110 80 L100 52 H88 Z'),
      r('a madár', bird(130, 150))
    ]
  },
  // ---------- Állatok ----------
  {
    id: 'cat',
    name: 'Cica',
    theme: 'animals',
    few: [
      r('a háttér', SKY_ALL),
      r('a bal füle', 'M50 70 L56 24 L90 54 Z'),
      r('a jobb füle', 'M150 70 L144 24 L110 54 Z'),
      r('a cica feje', E(100, 104, 64, 56)),
      r('az orra', 'M92 110 H108 L100 120 Z'),
      r('a gombolyag', C(170, 172, 20))
    ],
    more: [
      r('a bal szeme', E(76, 92, 10, 12)),
      r('a jobb szeme', E(124, 92, 10, 12)),
      r('a bal belső fül', 'M58 62 L60 36 L80 54 Z'),
      r('a jobb belső fül', 'M142 62 L140 36 L120 54 Z'),
      r('a nyakörv', 'M60 150 C80 162 120 162 140 150 L140 160 C120 172 80 172 60 160 Z'),
      r('a gombolyag csíkja', 'M154 162 C164 172 174 178 186 178 C180 164 170 158 154 162 Z')
    ]
  },
  {
    id: 'bear',
    name: 'Maci',
    theme: 'animals',
    few: [
      r('a háttér', SKY_ALL),
      r('a bal füle', C(52, 52, 22)),
      r('a jobb füle', C(148, 52, 22)),
      r('a maci feje', C(100, 104, 64)),
      r('a pofája', E(100, 130, 28, 22)),
      r('az orra', E(100, 120, 10, 7))
    ],
    more: [
      r('a bal belső fül', C(50, 50, 11)),
      r('a jobb belső fül', C(150, 50, 11)),
      r('a bal szeme', C(78, 90, 7)),
      r('a jobb szeme', C(122, 90, 7)),
      r('a bal pofi', C(60, 128, 9)),
      r('a jobb pofi', C(140, 128, 9)),
      r('a masni', 'M100 176 L76 164 V188 Z M100 176 L124 164 V188 Z')
    ]
  },
  {
    id: 'chick',
    name: 'Csibe',
    theme: 'animals',
    few: [
      r('az ég', R(0, 0, 200, 160)),
      r('a fű', R(0, 160, 200, 40)),
      r('a csibe teste', E(100, 110, 50, 56)),
      r('a tojáshéj', 'M44 130 L60 118 L76 132 L92 118 L108 132 L124 118 L140 132 L156 118 V160 C156 186 44 186 44 160 Z'),
      r('a csőre', 'M92 96 H108 L100 108 Z'),
      r('a nap', C(170, 30, 14))
    ],
    more: [
      r('a bal szeme', C(84, 84, 6)),
      r('a jobb szeme', C(116, 84, 6)),
      r('a bal szárnya', 'M52 104 C40 110 40 124 54 126 Z'),
      r('a jobb szárnya', 'M148 104 C160 110 160 124 146 126 Z'),
      r('a taraja', 'M92 58 C92 44 100 44 100 54 C100 44 108 44 108 58 Z'),
      r('a virág', C(20, 180, 8))
    ]
  },
  {
    id: 'turtle',
    name: 'Teknős',
    theme: 'animals',
    few: [
      r('az ég', R(0, 0, 200, 150)),
      r('a fű', R(0, 150, 200, 50)),
      r('a teknős feje', C(162, 126, 16)),
      r('a lábai', `${R(50, 140, 20, 24)} ${R(116, 140, 20, 24)}`),
      r('a páncélja', 'M30 146 C30 80 150 80 150 146 Z'),
      r('a nap', C(30, 30, 14))
    ],
    more: [
      r('a páncél közepe', 'M76 122 L88 106 H112 L124 122 L112 138 H88 Z'),
      r('a bal folt', C(52, 130, 8)),
      r('a jobb folt', C(134, 132, 7)),
      r('a szeme', C(168, 122, 6)),
      r('a farka', 'M32 138 L14 146 L32 146 Z')
    ]
  },
  {
    id: 'pig',
    name: 'Malac',
    theme: 'animals',
    few: [
      r('a háttér', SKY_ALL),
      r('a bal füle', 'M50 60 L44 24 L84 44 Z'),
      r('a jobb füle', 'M150 60 L156 24 L116 44 Z'),
      r('a malac feje', C(100, 104, 64)),
      r('az orra', E(100, 122, 26, 18)),
      r('a sár', 'M0 200 V178 C40 170 70 186 100 178 C130 170 160 186 200 178 V200 Z')
    ],
    more: [
      r('a bal orrlyuk', E(91, 122, 5, 7)),
      r('a jobb orrlyuk', E(109, 122, 5, 7)),
      r('a bal szeme', C(78, 88, 7)),
      r('a jobb szeme', C(122, 88, 7)),
      r('a bal pofi', C(56, 122, 9)),
      r('a jobb pofi', C(144, 122, 9))
    ]
  },
  {
    id: 'penguin',
    name: 'Pingvin',
    theme: 'animals',
    few: [
      r('az ég', R(0, 0, 200, 160)),
      r('a jég', R(0, 160, 200, 40)),
      r('a pingvin teste', E(100, 104, 52, 70)),
      r('a hasa', E(100, 118, 34, 52)),
      r('a csőre', 'M92 70 H108 L100 82 Z'),
      r('a lábai', `${E(80, 174, 14, 6)} ${E(120, 174, 14, 6)}`)
    ],
    more: [
      r('a bal szeme', C(86, 58, 6)),
      r('a jobb szeme', C(114, 58, 6)),
      r('a bal szárnya', 'M50 100 C36 120 40 140 54 146 Z'),
      r('a jobb szárnya', 'M150 100 C164 120 160 140 146 146 Z'),
      r('a sálja', 'M58 86 C80 96 120 96 142 86 L143 96 C120 106 80 106 57 96 Z'),
      r('a hópehely', S(30, 30, 10))
    ]
  },
  // ---------- Mesék ----------
  {
    id: 'castle',
    name: 'Kastély',
    theme: 'tales',
    few: [
      r('az ég', R(0, 0, 200, 180)),
      r('a fű', R(0, 180, 200, 20)),
      r('a fal', R(40, 90, 120, 90)),
      r('a bal torony', R(24, 70, 36, 110)),
      r('a jobb torony', R(140, 70, 36, 110)),
      r('a bal tető', 'M20 70 L42 30 L64 70 Z'),
      r('a jobb tető', 'M136 70 L158 30 L180 70 Z'),
      r('a kapu', 'M84 180 V140 Q100 118 116 140 V180 Z')
    ],
    more: [
      r('a bal ablak', R(34, 96, 16, 20)),
      r('a jobb ablak', R(150, 96, 16, 20)),
      r('a középső ablak', R(92, 100, 16, 18)),
      r('a bal zászló', 'M40 32 V12 L56 18 L44 24 V32 Z'),
      r('a jobb zászló', 'M156 32 V12 L172 18 L160 24 V32 Z'),
      r('a nap', C(100, 40, 14))
    ]
  },
  {
    id: 'crown',
    name: 'Korona',
    theme: 'tales',
    few: [
      r('a háttér', SKY_ALL),
      r('a párna', 'M20 170 C20 140 180 140 180 170 C180 190 20 190 20 170 Z'),
      r('a korona', 'M40 140 V70 L70 100 L100 50 L130 100 L160 70 V140 Z'),
      r('a pánt', R(40, 120, 120, 20)),
      r('a középső kő', C(100, 130, 8)),
      r('a csúcs gyöngye', C(100, 44, 8))
    ],
    more: [
      r('a bal gyöngy', C(40, 64, 7)),
      r('a jobb gyöngy', C(160, 64, 7)),
      r('a bal kő', C(66, 130, 7)),
      r('a jobb kő', C(134, 130, 7)),
      r('a nagy drágakő', 'M100 76 L110 92 L100 108 L90 92 Z'),
      r('a párna bojtjai', 'M24 176 L10 190 L22 192 Z M176 176 L190 190 L178 192 Z')
    ]
  },
  {
    id: 'coach',
    name: 'Tökhintó',
    theme: 'tales',
    few: [
      r('az ég', R(0, 0, 200, 160)),
      r('az út', R(0, 160, 200, 40)),
      r('a tök', 'M40 110 C40 50 160 50 160 110 C160 150 40 150 40 110 Z'),
      r('az ablak', 'M80 100 C80 80 120 80 120 100 V112 H80 Z'),
      r('a bal kerék', C(62, 150, 20)),
      r('a jobb kerék', C(138, 150, 20))
    ],
    more: [
      r('a tök szára', 'M96 66 C96 48 106 42 112 34 L117 38 C110 46 106 52 106 66 Z'),
      r('a bal kerékagy', C(62, 150, 7)),
      r('a jobb kerékagy', C(138, 150, 7)),
      r('a hold', C(170, 30, 14)),
      r('a csillag', S(30, 30, 10))
    ]
  },
  {
    id: 'wand',
    name: 'Varázspálca',
    theme: 'tales',
    few: [
      r('az ég', SKY_ALL),
      r('a felhő', bigCloud(120, 170)),
      r('a hold', C(36, 36, 16)),
      r('a pálca', 'M40 172 L120 92 L128 100 L48 180 Z'),
      r('a csillag', S(136, 76, 40))
    ],
    more: [
      r('a csillag közepe', C(136, 80, 11)),
      r('a pálca vége', 'M40 172 L52 160 L60 168 L48 180 Z'),
      r('az első szikra', S(60, 96, 9)),
      r('a második szikra', S(178, 136, 9)),
      r('a harmadik szikra', S(96, 26, 8))
    ]
  },
  {
    id: 'gingerbread',
    name: 'Mézeskalácsház',
    theme: 'tales',
    few: [
      r('az ég', R(0, 0, 200, 180)),
      r('a hó', R(0, 180, 200, 20)),
      r('a fal', R(44, 100, 112, 80)),
      r('a tető', 'M30 104 L100 40 L170 104 Z'),
      r('az ajtó', 'M86 180 V148 Q100 134 114 148 V180 Z'),
      r('az ablak', C(100, 80, 12))
    ],
    more: [
      r('a cukormáz', 'M30 104 L40 112 L50 104 L60 112 L70 104 L80 112 L90 104 L100 112 L110 104 L120 112 L130 104 L140 112 L150 104 L160 112 L170 104 Z'),
      r('a bal cukorka', C(66, 130, 9)),
      r('a jobb cukorka', C(134, 130, 9)),
      r('a nyalóka', `${R(180, 140, 5, 40)} ${C(182, 134, 12)}`),
      r('a hópehely', S(30, 30, 10))
    ]
  },
  {
    id: 'chest',
    name: 'Kincsesláda',
    theme: 'tales',
    few: [
      r('a háttér', SKY_ALL),
      r('a homok', 'M0 200 V160 Q100 140 200 160 V200 Z'),
      r('a láda', R(40, 100, 120, 70)),
      r('a fedele', 'M40 100 C40 60 160 60 160 100 Z'),
      r('a zár', R(90, 96, 20, 24)),
      r('az aranypénzek', `${C(24, 178, 10)} ${C(186, 186, 9)}`)
    ],
    more: [
      r('a bal pánt', R(58, 100, 12, 70)),
      r('a jobb pánt', R(130, 100, 12, 70)),
      r('a drágakő', 'M100 74 L109 83 L100 92 L91 83 Z'),
      r('a kagyló', shell(140, 196)),
      r('a csillag', S(30, 40, 10))
    ]
  }
];
