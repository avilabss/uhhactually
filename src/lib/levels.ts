export const levels = { gentle: 'Gentle', smug: 'Smug', roast: 'Roast me' } as const;

export type Level = keyof typeof levels;
export const levelNames = Object.keys(levels) as [Level, ...Level[]];

/** Long enough for anything a friend says out loud, short enough to fit the preview card. */
export const CLAIM_MAX = 200;
