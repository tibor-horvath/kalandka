import type { ComponentType, ReactNode } from 'react';
import { gardenMarks } from './garden/marks';
import type { WorldId } from './index';
import { robotMarks } from './robot/marks';
import { studioMarks } from './studio/marks';
import { towerMarks } from './tower/marks';

// Each world's small signs that shared screens draw: its reward (seed, bolt, bell) and its mark on paper stickers.
// Art only, so the album and the parents' corner can show every world without loading its screens.

export interface WorldMarks {
  RewardIcon: ComponentType<{ size?: number }>;
  /** The world's sign on a Feladatlapok sticker's badge, in the sticker's 100 × 100 box; `color` is the badge's. */
  SheetMark: ComponentType<{ color: string }>;
  /** A game's task drawn tiny for its card on the print shelf, where a glyph would be too small to read. */
  sheetTasks?: Partial<Record<string, ReactNode>>;
}

export const WORLD_MARKS: Record<WorldId, WorldMarks> = { garden: gardenMarks, robot: robotMarks, tower: towerMarks, studio: studioMarks };
