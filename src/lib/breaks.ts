const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });

/** Also right for languages that don't put spaces between words. */
export const countWords = (text: string) =>
	[...segmenter.segment(text)].filter((segment) => segment.isWordLike).length;

/**
 * Cuts a text where a line may end, for a canvas, which can't wrap text itself. Punctuation stays
 * with the word it belongs to.
 */
export function unbreakable(text: string): string[] {
	const parts: string[] = [];
	for (const { segment, isWordLike } of segmenter.segment(text)) {
		const last = parts.at(-1) ?? '';
		// An opening quote or bracket waits for its word.
		const waits = /^[^\p{L}\p{N}\s]+$/u.test(last);
		const starts =
			isWordLike || /^[\p{Ps}\p{Pi}]/u.test(segment) || (/\s$/.test(last) && segment.trim() !== '');
		if (!last || (starts && !waits)) parts.push(segment);
		else parts[parts.length - 1] += segment;
	}
	return parts;
}
