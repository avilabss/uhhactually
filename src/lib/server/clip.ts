/** Shortens a text by whole characters: half an emoji can't be stored or drawn. */
export function clip(text: string, max: number) {
	const letters = [...text];
	return letters.length > max ? `${letters.slice(0, max - 1).join('')}…` : text;
}
