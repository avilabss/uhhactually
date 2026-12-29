import { isSpan, type Span } from '../spans.ts';

/** Which part of the wall is asked for, in `?top=` and `?from=`. Anything odd is today's beginning. */
export function partOfWall(url: URL): { span: Span; from: number } {
	const top = url.searchParams.get('top');
	const from = Number(url.searchParams.get('from'));
	return {
		span: isSpan(top) ? top : 'today',
		from: Number.isSafeInteger(from) && from > 0 ? from : 0
	};
}
