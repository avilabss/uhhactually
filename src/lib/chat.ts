/**
 * One message, as in a screenshot of a chat. `mine` is on the right: whoever took the screenshot.
 * `name` is made up, and only there when it helps to tell people apart.
 */
export type Line = { mine: boolean; text: string; name?: string };

/** Enough to get the joke, few enough to read before it. */
export const CHAT_LINES = 5;

/** The name to write above a message. As in chat apps, only above the first of several in a row. */
export const nameAbove = (lines: Line[], index: number) =>
	lines[index].name === lines[index - 1]?.name ? undefined : lines[index].name;
