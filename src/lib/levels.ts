import type { ArtId } from './art.ts';

/** How mean. Picking one repaints the entrance and changes the mood of the man in the frame. */
export const levels = {
	gentle: { label: 'Gentle', wall: '#1f6b4c', art: 'silence' },
	smug: { label: 'Smug', wall: '#2e4ba6', art: 'mocking' },
	roast: { label: 'Roast', wall: '#a32a1c', art: 'yawning' }
} as const satisfies Record<string, { label: string; wall: string; art: ArtId }>;

export type Level = keyof typeof levels;
export const levelNames = Object.keys(levels) as [Level, ...Level[]];

/** Long enough for anything a friend says out loud, short enough to fit the preview card. */
export const CLAIM_MAX = 200;
