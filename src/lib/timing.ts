/**
 * When a word of the joke appears, in seconds: “Uhh, actually,” first, a pause, then the rest word by
 * word. Set by eye: a little faster than people read, so nobody waits for a word.
 */
export const wordDelay = (index: number) => (index < 2 ? index * 0.2 : 0.8 + (index - 2) * 0.055);
