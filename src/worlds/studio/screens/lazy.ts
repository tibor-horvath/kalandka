import { lazy } from 'react';

type StudioWorld = typeof import('./world');

/** Loads the Festőműhely. App starts it once the app is on screen, like the other worlds, so it is ready before a child sails there. */
export const loadStudioWorld = () => import('./world');

/** One Festőműhely screen, drawn once the chunk is in (App wraps the screens in Suspense). */
export const studioScreen = <K extends keyof StudioWorld>(name: K) => lazy(async () => ({ default: (await loadStudioWorld())[name] }));
