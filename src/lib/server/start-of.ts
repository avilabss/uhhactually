/** Where a page of the wall starts, from `?from=`. Anything odd is the beginning. */
export function startOf(url: URL): number {
	const from = Number(url.searchParams.get('from'));
	return Number.isSafeInteger(from) && from > 0 ? from : 0;
}
