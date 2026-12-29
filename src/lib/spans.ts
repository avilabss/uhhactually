/** The home page's list, as in “Most insufferable today”: by the likes of the last so many days. */
export const spans = {
	today: { label: 'today', days: 1 },
	week: { label: 'this week', days: 7 },
	month: { label: 'this month', days: 30 },
	ever: { label: 'of all time', days: undefined }
} as const;

export type Span = keyof typeof spans;
export const isSpan = (name: unknown): name is Span =>
	typeof name === 'string' && Object.hasOwn(spans, name);
