import { VISITOR_SECRET } from '$app/env/private';
import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { createHmac, randomUUID } from 'node:crypto';
import { networkOf } from './network.ts';

const COOKIE = 'visitor';

const fingerprint = (value: string) =>
	createHmac('sha256', VISITOR_SECRET).update(value).digest('base64url');

/** Who this browser is, if it has done anything here before. */
export function knownVisitor(cookies: Cookies) {
	const id = cookies.get(COOKIE);
	return id && fingerprint(id);
}

/** The same, but gives a new browser its cookie: call it only when someone does something. */
export function visitor(cookies: Cookies) {
	let id = cookies.get(COOKIE);
	if (!id) {
		id = randomUUID();
		// 400 days is the longest browsers keep a cookie.
		cookies.set(COOKIE, id, { maxAge: 60 * 60 * 24 * 400, sameSite: 'lax', httpOnly: true });
	}
	return fingerprint(id);
}

export const address = (event: RequestEvent) => fingerprint(networkOf(event.getClientAddress()));
