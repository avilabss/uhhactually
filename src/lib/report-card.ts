/** Made-up marks that stay the same for a correction, worked out from its ID. */
export function reportCard(id: string) {
	// The usual string hash; the shifts below only keep the marks from moving together.
	let seed = 0;
	for (const char of id) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
	// Out of fashion one day, but for now aura is lost by the hundred, up to thousands.
	return [
		['Technically true', `${91 + (seed % 9)}%`],
		['Helpful', `${(seed >>> 4) % 5}%`],
		['Chance of being invited again', `0.${1 + ((seed >>> 8) % 9)}%`],
		['Aura', `−${(1 + ((seed >>> 12) % 99)) * 100}`]
	] as const;
}
