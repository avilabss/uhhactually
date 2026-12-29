import { expect, test } from 'vitest';
import { whereabouts } from './whereabouts.ts';

const now = new Date('2026-12-29T20:44:00Z');

test('the time is the visitor’s, not the server’s', () => {
	const headers = new Headers({
		'x-vercel-ip-country': 'IN',
		'x-vercel-ip-timezone': 'Asia/Kolkata'
	});
	expect(whereabouts(headers, now)).toEqual({ country: 'IN', time: 'Wednesday 02:14' });
});

test('without Vercel’s headers there’s nothing to say', () => {
	expect(whereabouts(new Headers(), now)).toEqual({ country: undefined, time: undefined });
});
