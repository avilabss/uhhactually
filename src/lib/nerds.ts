// Cuts instead of rounding, or 999,999 likes would be 1000 kilonerds.
const trim = (value: number) => String(Math.floor(value * 100) / 100);

/** The metric system. A single like is a millinerd, which is wrong, and stays wrong. */
export function formatNerds(likes: number): string {
	if (likes === 1) return '1 millinerd';
	if (likes < 1_000) return `${likes} nerds`;
	const [value, unit] = likes < 1_000_000 ? [likes / 1_000, 'kilonerd'] : [likes / 1e6, 'meganerd'];
	return `${trim(value)} ${unit}${value === 1 ? '' : 's'}`;
}
