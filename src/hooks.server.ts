import type { HandleServerError } from '@sveltejs/kit/hooks';
import { DrizzleQueryError } from 'drizzle-orm';

export const handleError: HandleServerError = ({ kind, error }) => {
	if (kind !== 'unknown') return;
	// A failed query's message lists its values: what visitors wrote, which has no place in a log.
	const cause = error instanceof DrizzleQueryError ? error.cause : error;
	console.error(cause instanceof Error ? cause.stack : 'Unknown error');
};
