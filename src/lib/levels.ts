import type { ArtId } from './art.ts';

/** How mean. Picking one repaints the entrance and changes who looks at you from the frame. */
export const levels = {
	gentle: { label: 'Gentle', wall: '#1f6b4c', art: 'mask' },
	smug: { label: 'Smug', wall: '#2e4ba6', art: 'letter' },
	roast: { label: 'Roast', wall: '#a32a1c', art: 'point' }
} as const satisfies Record<string, { label: string; wall: string; art: ArtId }>;

export type Level = keyof typeof levels;
export const levelNames = Object.keys(levels) as [Level, ...Level[]];

/** Long enough for anything a friend says out loud, short enough to fit the preview card. */
export const CLAIM_MAX = 200;
