import { rng } from '../lib/rng';
import { balanceIn, spentIn } from './balance';
import { SUBJECTS, THEMES, type PictureRegion, type Subject, type ThemeId } from './galleryPictures';
import type { Progress } from './progress';

export { THEMES, type PictureRegion, type ThemeId } from './galleryPictures';

// The Képtár: the Festőműhely's reward place. The child picks an outline for Pötty's easel (each day a few per
// theme, every theme open, each picture with few or many parts) and colours it in with paint earned in the games:
// a colour from the palette, lighter or darker, a pattern over it, or a colour of their own mixed from two. The first
// paint on a part costs a drop; painting over it is free, so a choice is never wasted. Once every part has its
// colour, a frame hangs the picture in its theme's room on the gallery wall. Nothing is ever taken down.

/** One version of a picture: the easy one (`few` parts) or the harder one with more. */
export interface Picture {
  /** The subject's id for the easy version (the first eight pictures keep their old ids), `<id>+` for the harder one. */
  id: string;
  subject: string;
  name: string;
  theme: ThemeId;
  level: 'few' | 'many';
  regions: PictureRegion[];
}

export const MANY_SUFFIX = '+';

/** Every picture, both versions of each subject. */
export const PICTURES: Picture[] = SUBJECTS.flatMap((s) => [
  { id: s.id, subject: s.id, name: s.name, theme: s.theme, level: 'few' as const, regions: s.few },
  { id: s.id + MANY_SUFFIX, subject: s.id, name: s.name, theme: s.theme, level: 'many' as const, regions: [...s.few, ...s.more] }
]);

const BY_ID = new Map(PICTURES.map((p) => [p.id, p]));

export function pictureById(id: string): Picture | undefined {
  return BY_ID.get(id);
}

/** The two versions of a subject: [few, many]. */
export function versionsOf(subject: string): [Picture, Picture] {
  return [BY_ID.get(subject)!, BY_ID.get(subject + MANY_SUFFIX)!];
}

export function subjectsIn(theme: ThemeId): Subject[] {
  return SUBJECTS.filter((s) => s.theme === theme);
}

/** The paint a part costs the first time it is coloured, and a frame for a finished picture. */
export const PART_COST = 1;
export const FRAME_COST = 2;

/** The colours on Pötty's palette. */
export const PALETTE = ['#E5484D', '#F08A24', '#FFC93C', '#3D8F3F', '#4FB7B3', '#2E86DE', '#7A4FB5', '#F59AB0', '#8A5A3B', '#FFFFFF'];

/** The patterns a part can wear over its colour. */
export const PATTERNS = ['dots', 'stripes', 'checks', 'waves', 'stars'] as const;
export type PatternId = (typeof PATTERNS)[number];

/** Colours the child mixed and kept, newest first. */
export const OWN_COLOURS_MAX = 5;

/** The frames a finished picture can hang in; `paint` is the frame's CSS background. */
export const FRAMES = [
  { id: 'gold', name: 'Arany', paint: '#F2B33D' },
  { id: 'wood', name: 'Fa', paint: '#A0693D' },
  { id: 'rose', name: 'Rózsa', paint: '#F59AB0' },
  { id: 'dots', name: 'Pöttyös', paint: 'radial-gradient(circle, #FFFFFF 0 3px, transparent 3.5px) 0 0 / 12px 12px, #2E86DE' },
  { id: 'stripes', name: 'Csíkos', paint: 'repeating-linear-gradient(45deg, #E5484D 0 7px, #FFFFFF 7px 13px)' },
  {
    id: 'rainbow',
    name: 'Szivárvány',
    paint: 'linear-gradient(90deg, #E5484D 0 17%, #F08A24 17% 33%, #FFC93C 33% 50%, #3D8F3F 50% 67%, #2E86DE 67% 83%, #7A4FB5 83%)'
  }
] as const;

export type FrameId = (typeof FRAMES)[number]['id'];

export function frameOf(id: string | undefined) {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0];
}

// ---------- colours ----------

/** A painted part: its colour, and a pattern over it or none. Saved as "#RRGGBB" or "#RRGGBB:dots". */
export interface Fill {
  color: string;
  pattern: PatternId | null;
}

export function readFill(saved: string | null | undefined): Fill | null {
  if (!saved) return null;
  const [color, pattern] = saved.split(':');
  return { color, pattern: (PATTERNS as readonly string[]).includes(pattern) ? (pattern as PatternId) : null };
}

export function writeFill(f: Fill): string {
  return f.pattern ? `${f.color}:${f.pattern}` : f.color;
}

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0) as [number, number, number];
}

function hex(c: number[]): string {
  return '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Two colours mixed, `t` of the way from the first to the second. */
export function mixColours(a: string, b: string, t = 0.5): string {
  const x = rgb(a);
  const y = rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t));
}

/**
 * Two paints stirred together, as on a real palette: yellow and blue make green, red and yellow orange. A geometric
 * mean per channel (softened, so a channel at zero does not blacken the mix) behaves like paint, not like light.
 */
export function paintMix(a: string, b: string): string {
  const x = rgb(a);
  const y = rgb(b);
  return hex(x.map((v, i) => Math.sqrt((v + 20) * (y[i] + 20)) - 20));
}

export type Shade = 'light' | 'base' | 'dark';

/** A palette colour made lighter (towards white) or darker (towards ink). */
export function shadeOf(color: string, shade: Shade): string {
  return shade === 'light' ? mixColours(color, '#FFFFFF', 0.5) : shade === 'dark' ? mixColours(color, '#10233A', 0.35) : color;
}

/** How light a colour looks, 0 … 1: a pattern over a light colour is drawn dark, over a dark one light. */
export function lightness(color: string): number {
  const [r, g, b] = rgb(color);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// ---------- the save ----------

export function paintBalance(p: Progress): number {
  return balanceIn(p, 'studio');
}

/** The saved fills of a picture's parts (null: not yet painted). */
export function colorsOf(p: Progress, id: string): (string | null)[] {
  const pic = pictureById(id);
  if (!pic) return [];
  const saved = p.gallery[id] ?? [];
  return pic.regions.map((_, i) => saved[i] ?? null);
}

export function fillsOf(p: Progress, id: string): (Fill | null)[] {
  return colorsOf(p, id).map(readFill);
}

/** The version of a subject framed on the wall, if any. */
export function framedVersion(p: Progress, subject: string): Picture | null {
  return versionsOf(subject).find((v) => p.galleryFramed[v.id]) ?? null;
}

/** The pictures already framed and hung, in the order of the themes. */
export function framedPictures(p: Progress): Picture[] {
  return SUBJECTS.map((s) => framedVersion(p, s.id)).filter((x): x is Picture => x !== null);
}

/** Parts painted on this picture so far. */
export function paintedCount(p: Progress, id: string): number {
  return colorsOf(p, id).filter((c) => c !== null).length;
}

/** A picture the child has started and not framed. */
function started(p: Progress, pic: Picture): boolean {
  return !framedVersion(p, pic.subject) && paintedCount(p, pic.id) > 0;
}

/**
 * The picture on the easel: the one the child put there, unless it hangs on the wall by now. A save from before the
 * picker has none chosen; its easel holds the first picture started, as it did then. Null: the child picks one.
 */
export function easelPicture(p: Progress): Picture | null {
  const chosen = p.galleryEasel ? pictureById(p.galleryEasel) : undefined;
  if (chosen && !framedVersion(p, chosen.subject)) return chosen;
  if (p.galleryEasel) return null;
  return PICTURES.find((x) => started(p, x)) ?? null;
}

/** Puts a picture on the easel. Free: what was painted on the one before stays saved for later. */
export function putOnEasel(p: Progress, id: string): Progress {
  return { ...p, galleryEasel: id };
}

/** Pictures one visit (one day) offers per theme. */
export const VISIT_PICTURES = 3;

function dayNumber(day: string): number {
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) % 1_000_003;
  return h;
}

/**
 * The pictures a theme offers today: those started and not framed come first, so nothing begun gets lost; the
 * rest of the VISIT_PICTURES are picked by the day from the subjects not on the wall yet.
 */
export function todaysSubjects(p: Progress, theme: ThemeId, day: string): Subject[] {
  const open = subjectsIn(theme).filter((s) => !framedVersion(p, s.id));
  const begun = open.filter((s) => versionsOf(s.id).some((v) => paintedCount(p, v.id) > 0));
  const r = rng(dayNumber(day) * 7 + THEMES.findIndex((t) => t.id === theme) * 131 + 3);
  const rest = open
    .filter((s) => !begun.includes(s))
    .map((s) => ({ s, k: r() }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.s);
  return [...begun, ...rest].slice(0, Math.max(VISIT_PICTURES, begun.length));
}

/** The theme whose turn it is today, for the picker to open on. */
export function themeOfDay(day: string): ThemeId {
  return THEMES[dayNumber(day) % THEMES.length].id;
}

/** What painting this part costs now: nothing to paint over a colour already there. */
export function paintCost(p: Progress, id: string, part: number): number {
  return colorsOf(p, id)[part] === null ? PART_COST : 0;
}

export function canPaint(p: Progress, id: string, part: number): boolean {
  return paintBalance(p) >= paintCost(p, id, part);
}

/** Paints a part ("#RRGGBB", or "#RRGGBB:pattern"). Callers check canPaint first. */
export function paintPart(p: Progress, id: string, part: number, fill: string): Progress {
  const cost = paintCost(p, id, part);
  const colors = colorsOf(p, id);
  colors[part] = fill;
  return { ...p, gallery: { ...p.gallery, [id]: colors }, worlds: cost ? spentIn(p, 'studio', cost) : p.worlds };
}

/** Takes back the first paint on a part (the easel's undo): the part is white again and its drop of paint returns. */
export function unpaintPart(p: Progress, id: string, part: number): Progress {
  const colors = colorsOf(p, id);
  if (colors[part] === null) return p;
  colors[part] = null;
  return { ...p, gallery: { ...p.gallery, [id]: colors }, worlds: spentIn(p, 'studio', -PART_COST) };
}

/** Every part of the picture has its colour. */
export function pictureDone(p: Progress, id: string): boolean {
  const colors = colorsOf(p, id);
  return colors.length > 0 && colors.every((c) => c !== null);
}

export function canFrame(p: Progress, id: string): boolean {
  const pic = pictureById(id);
  return !!pic && pictureDone(p, id) && !framedVersion(p, pic.subject) && paintBalance(p) >= FRAME_COST;
}

/**
 * Hangs a finished picture in its room in the frame chosen. The easel keeps its id, now framed, so it counts as
 * empty (an easel never chosen would fall back to an older picture started). Callers check canFrame first.
 */
export function frame(p: Progress, id: string, frameId: FrameId): Progress {
  return { ...p, galleryFramed: { ...p.galleryFramed, [id]: frameId }, galleryEasel: id, worlds: spentIn(p, 'studio', FRAME_COST) };
}

/** Keeps a mixed colour among the child's own, newest first. */
export function keepOwnColour(p: Progress, color: string): Progress {
  return { ...p, galleryColours: [color, ...p.galleryColours.filter((c) => c !== color)].slice(0, OWN_COLOURS_MAX) };
}

/** Parts painted across all pictures, for the album. */
export function partsPainted(p: Progress): number {
  return PICTURES.reduce((n, pic) => n + paintedCount(p, pic.id), 0);
}

/** A whole room of the wall is full: every picture of a theme hangs in it. */
export function fullRooms(p: Progress): number {
  return THEMES.filter((t) => subjectsIn(t.id).every((s) => framedVersion(p, s.id))).length;
}

/** Something to do in the Képtár: a part to paint, or a finished picture to frame. */
export function canCreate(p: Progress): boolean {
  const pic = easelPicture(p);
  if (!pic) return paintBalance(p) >= PART_COST && framedPictures(p).length < SUBJECTS.length;
  return pictureDone(p, pic.id) ? canFrame(p, pic.id) : paintBalance(p) >= PART_COST;
}
