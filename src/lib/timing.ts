import { countWords } from './breaks.ts';

/**
 * When a word of the joke appears, in seconds: “Uhh, actually,” first, a pause, then the rest word by
 * word. Set by eye: a little faster than people read, so nobody waits for a word.
 */
export const wordDelay = (index: number) => (index < 2 ? index * 0.2 : 0.8 + (index - 2) * 0.055);

/** People read about four words a second; what was said first, then the joke. */
const READING = 0.25;

/** When the joke starts and ends in a story, and how long that has to play at least. In seconds. */
export function storyTimes(said: string[], joke: string) {
	const words = said.reduce((sum, text) => sum + countWords(text), 0);
	// Nobody waits more than about four seconds for the joke, or seven after a chat.
	const jokeAt = 0.9 + Math.min(said.length > 1 ? 6 : 3, words * READING);
	const spoken = jokeAt + wordDelay(joke.split(' ').length);
	// A second more than reading takes, before it starts over.
	return { jokeAt, spoken, enough: spoken + countWords(joke) * READING + 1 };
}
