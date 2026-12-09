import { balanceIn, spentIn } from './balance';
import type { Progress } from './progress';

// The Képtár: the Festőműhely's reward place. On Pötty's easel stands a picture in outline; paint earned in the
// games colours it in, one part at a time, in whatever colours the child picks. A part already painted can be
// painted over for free, so a choice is never wasted. Once every part has its colour, a frame hangs the picture on
// the gallery wall and the next outline goes up on the easel. Nothing is ever taken down.

export interface PictureRegion {
  /** As Pötty says it when tapped: "a vitorla". */
  name: string;
  /** The shape in the picture's 200 × 200 box. */
  d: string;
}

export interface Picture {
  id: string;
  name: string;
  regions: PictureRegion[];
}

const r = (name: string, d: string): PictureRegion => ({ name, d });

/** The pictures, in the order they go up on the easel. */
export const PICTURES: Picture[] = [
  {
    id: 'boat',
    name: 'Vitorlás',
    regions: [
      r('az ég', 'M0 0 H200 V130 H0 Z'),
      r('a nap', 'M170 32 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0'),
      r('a nagy vitorla', 'M98 24 V112 H40 Z'),
      r('a kis vitorla', 'M106 40 V112 H150 Z'),
      r('a hajó', 'M30 120 H170 L150 150 H50 Z'),
      r('a víz', 'M0 140 Q25 130 50 140 T100 140 T150 140 T200 140 V200 H0 Z')
    ]
  },
  {
    id: 'house',
    name: 'Házikó',
    regions: [
      r('a fal', 'M40 90 H160 V180 H40 Z'),
      r('a tető', 'M28 92 L100 30 L172 92 Z'),
      r('a kémény', 'M130 40 H148 V70 L130 56 Z'),
      r('az ajtó', 'M88 128 H112 V180 H88 Z'),
      r('a bal ablak', 'M52 106 H78 V132 H52 Z'),
      r('a jobb ablak', 'M122 106 H148 V132 H122 Z'),
      r('a fű', 'M0 180 H200 V200 H0 Z')
    ]
  },
  {
    id: 'flower',
    name: 'Virág',
    regions: [
      r('a szirmok', 'M100 20 C120 20 124 44 112 56 C130 46 152 58 146 78 C142 96 120 96 112 88 C122 104 112 126 94 122 C76 118 78 96 86 88 C74 98 52 94 52 76 C52 56 74 48 88 56 C76 42 80 20 100 20 Z'),
      r('a virág közepe', 'M100 72 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0'),
      r('a szár', 'M96 120 H104 V170 H96 Z'),
      r('a bal levél', 'M96 150 C80 130 56 136 54 146 C66 156 84 156 96 150 Z'),
      r('a jobb levél', 'M104 140 C120 120 144 126 146 136 C134 146 116 146 104 140 Z'),
      r('a cserép', 'M66 166 H134 L124 198 H76 Z')
    ]
  },
  {
    id: 'fish',
    name: 'Halacska',
    regions: [
      r('a víz', 'M0 0 H200 V200 H0 Z'),
      r('a hal teste', 'M30 100 C50 56 120 56 140 100 C120 144 50 144 30 100 Z'),
      r('a farka', 'M138 100 L180 70 V130 Z'),
      r('az uszonya', 'M70 70 C80 50 100 50 110 66 Z'),
      r('a nagy buborék', 'M60 34 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'),
      r('a kis buborék', 'M40 14 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0'),
      r('a homok', 'M0 176 Q50 164 100 176 T200 176 V200 H0 Z')
    ]
  },
  {
    id: 'balloon',
    name: 'Hőlégballon',
    regions: [
      r('az ég', 'M0 0 H200 V200 H0 Z'),
      r('a ballon', 'M100 14 C150 14 164 60 150 90 C140 110 116 124 100 128 C84 124 60 110 50 90 C36 60 50 14 100 14 Z'),
      r('a csík', 'M86 16 C78 50 80 100 94 127 H106 C120 100 122 50 114 16 C106 14 94 14 86 16 Z'),
      r('a kosár', 'M84 150 H116 V176 H84 Z'),
      r('a felhő', 'M20 170 c0 -14 18 -18 26 -10 c6 -12 28 -10 30 4 c12 0 14 18 0 18 H26 c-8 0 -10 -8 -6 -12 Z'),
      r('a nap', 'M172 30 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0')
    ]
  },
  {
    id: 'butterfly',
    name: 'Pillangó',
    regions: [
      r('a bal felső szárny', 'M96 90 C70 30 20 30 24 70 C28 96 70 100 96 94 Z'),
      r('a jobb felső szárny', 'M104 90 C130 30 180 30 176 70 C172 96 130 100 104 94 Z'),
      r('a bal alsó szárny', 'M96 102 C70 104 40 120 48 150 C58 172 90 148 96 112 Z'),
      r('a jobb alsó szárny', 'M104 102 C130 104 160 120 152 150 C142 172 110 148 104 112 Z'),
      r('a teste', 'M100 60 C108 60 108 70 106 84 L104 150 C102 158 98 158 96 150 L94 84 C92 70 92 60 100 60 Z'),
      r('a fű', 'M0 180 H200 V200 H0 Z')
    ]
  },
  {
    id: 'mushroom',
    name: 'Gomba',
    regions: [
      r('a kalapja', 'M24 100 C24 40 176 40 176 100 Z'),
      r('a nagy pötty', 'M80 70 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'),
      r('a kis pötty', 'M128 64 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0'),
      r('a tönkje', 'M76 100 H124 L128 172 H72 Z'),
      r('a fű', 'M0 172 H200 V200 H0 Z'),
      r('a csiga háza', 'M164 160 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0')
    ]
  },
  {
    id: 'rocket',
    name: 'Rakéta',
    regions: [
      r('az ég', 'M0 0 H200 V200 H0 Z'),
      r('a rakéta teste', 'M80 60 C80 40 90 24 100 14 C110 24 120 40 120 60 V140 H80 Z'),
      r('az ablak', 'M100 76 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0'),
      r('a bal szárny', 'M80 110 L56 150 H80 Z'),
      r('a jobb szárny', 'M120 110 L144 150 H120 Z'),
      r('a láng', 'M84 142 H116 C114 160 106 176 100 186 C94 176 86 160 84 142 Z'),
      r('a csillag', 'M40 40 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1 Z')
    ]
  }
];

/** The paint a part costs the first time it is coloured, and a frame for a finished picture. */
export const PART_COST = 1;
export const FRAME_COST = 2;

/** The colours on Pötty's palette. */
export const PALETTE = ['#E5484D', '#F08A24', '#FFC93C', '#3D8F3F', '#4FB7B3', '#2E86DE', '#7A4FB5', '#F59AB0', '#8A5A3B', '#FFFFFF'];

/** The frames a finished picture can hang in. */
export const FRAMES = [
  { id: 'gold', name: 'arany keret', color: '#F2B33D' },
  { id: 'wood', name: 'fakeret', color: '#A0693D' },
  { id: 'rose', name: 'rózsaszín keret', color: '#F59AB0' }
] as const;

export type FrameId = (typeof FRAMES)[number]['id'];

export function paintBalance(p: Progress): number {
  return balanceIn(p, 'studio');
}

/** The colours given to a picture's parts so far (null: not yet painted). */
export function colorsOf(p: Progress, id: string): (string | null)[] {
  const pic = PICTURES.find((x) => x.id === id)!;
  const saved = p.gallery[id] ?? [];
  return pic.regions.map((_, i) => saved[i] ?? null);
}

/** The pictures already framed and hung, in order. */
export function framedPictures(p: Progress): Picture[] {
  return PICTURES.filter((x) => p.galleryFramed[x.id]);
}

/** The picture on the easel: the first one not framed yet, or null once every picture hangs on the wall. */
export function easelPicture(p: Progress): Picture | null {
  return PICTURES.find((x) => !p.galleryFramed[x.id]) ?? null;
}

/** What painting this part costs now: nothing to paint over a colour already there. */
export function paintCost(p: Progress, id: string, part: number): number {
  return colorsOf(p, id)[part] === null ? PART_COST : 0;
}

export function canPaint(p: Progress, id: string, part: number): boolean {
  return paintBalance(p) >= paintCost(p, id, part);
}

/** Paints a part of the easel's picture. Callers check canPaint first. */
export function paintPart(p: Progress, id: string, part: number, color: string): Progress {
  const cost = paintCost(p, id, part);
  const colors = colorsOf(p, id);
  colors[part] = color;
  return { ...p, gallery: { ...p.gallery, [id]: colors }, worlds: cost ? spentIn(p, 'studio', cost) : p.worlds };
}

/** Every part of the picture has its colour. */
export function pictureDone(p: Progress, id: string): boolean {
  return colorsOf(p, id).every((c) => c !== null);
}

export function canFrame(p: Progress, id: string): boolean {
  return pictureDone(p, id) && !p.galleryFramed[id] && paintBalance(p) >= FRAME_COST;
}

/** Hangs a finished picture on the wall in the frame chosen. Callers check canFrame first. */
export function frame(p: Progress, id: string, frameId: FrameId): Progress {
  return { ...p, galleryFramed: { ...p.galleryFramed, [id]: frameId }, worlds: spentIn(p, 'studio', FRAME_COST) };
}

/** Parts painted across all pictures, for the album. */
export function partsPainted(p: Progress): number {
  return PICTURES.reduce((n, pic) => n + colorsOf(p, pic.id).filter((c) => c !== null).length, 0);
}

/** Something to do in the Képtár: a part to paint, or a finished picture to frame. */
export function canCreate(p: Progress): boolean {
  const pic = easelPicture(p);
  if (!pic) return false;
  return pictureDone(p, pic.id) ? canFrame(p, pic.id) : paintBalance(p) >= PART_COST;
}
