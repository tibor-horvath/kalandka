import type { Plugin } from 'vite';

export const NOTICES_FILE: string;
export const NOTICES_DATA: string;
export const NOT_BUNDLED: string[];
export function thirdPartyNotices(): Plugin;
