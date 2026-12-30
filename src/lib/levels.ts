import type { ArtId } from './art.ts';

/** What the entrance shows being corrected, so that nobody has to be told how this works. */
export const EXAMPLE = 'I’m five minutes away';

/**
 * How mean. Picking one repaints the entrance, and changes who looks at you from the frame and what
 * they say about EXAMPLE.
 */
export const levels = {
	gentle: {
		label: 'Gentle',
		wall: '#1f6b4c',
		art: 'mask',
		says: 'Uhh, actually, minutes aren’t a distance. But take your time. You were going to.'
	},
	smug: {
		label: 'Smug',
		wall: '#2e4ba6',
		art: 'letter',
		says: 'Uhh, actually, that’s a time, not a place. The place is your shower.'
	},
	roast: {
		label: 'Roast',
		wall: '#a32a1c',
		art: 'point',
		says: 'Uhh, actually, you’re five minutes from finding your trousers. We’ve ordered without you.'
	}
} as const satisfies Record<string, { label: string; wall: string; art: ArtId; says: string }>;

export type Level = keyof typeof levels;
export const levelNames = Object.keys(levels) as [Level, ...Level[]];

/** Long enough for anything a friend says out loud, short enough to fit the preview card. */
export const CLAIM_MAX = 200;
