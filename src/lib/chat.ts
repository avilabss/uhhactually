/** One message, as in a screenshot of a chat. `mine` is on the right: whoever took the screenshot. */
export type Line = { mine: boolean; text: string };

/** Enough to get the joke, few enough to read before it. */
export const CHAT_LINES = 5;
