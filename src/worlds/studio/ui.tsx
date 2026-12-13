import type { WorldScreens } from '../screens';
import { loadStudioWorld, studioScreen } from './screens/lazy';

/** The Festőműhely's screens, in a chunk of their own (see screens/lazy.ts). */
export const studioScreens: WorldScreens<'studio'> = {
  hub: studioScreen('StudioHome'),
  reward: studioScreen('Gallery'),
  preload: loadStudioWorld,
  games: {
    road: studioScreen('Road'),
    lines: studioScreen('Lines'),
    cut: studioScreen('Cut'),
    dots: studioScreen('Dots'),
    copy: studioScreen('Copy'),
    maze: studioScreen('Maze'),
    colour: studioScreen('Colour')
  }
};
