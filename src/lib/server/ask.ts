import { DAILY_CORRECTIONS } from '$app/env/private';
import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { pickArt } from '../art.ts';
import type { Level } from '../levels.ts';
import { correct, type Verdict } from './corrector.ts';
import { anyFromWall, create } from './corrections.ts';
import { db } from './db/index.ts';
import { admit, PER_ADDRESS } from './limits.ts';
import { address, visitor } from './visitor.ts';

/**
 * Has a claim corrected and sends the visitor to its page. Returns only when there is no page to
 * go to: something went wrong, or the answer isn't a joke.
 */
export async function ask(event: RequestEvent, claim: string, level: Level, parentId?: string) {
	const admitted = await admit(db, 'correct', address(event), DAILY_CORRECTIONS);
	if (admitted === 'address')
		return fail(429, {
			problem: `That’s your ${PER_ADDRESS.correct} corrections for today. Uhh, actually, most people stop at two.`
		});
	if (admitted === 'site')
		return fail(503, {
			problem: 'The experts have corrected enough people for one day. They’ll be back tomorrow.',
			favourite: await anyFromWall(db)
		});

	let verdict: Verdict;
	try {
		verdict = await correct(claim, level);
	} catch (cause) {
		// Only the message: the error's fields hold what the visitor wrote, and we promise not to keep it.
		console.error(`No correction from the AI: ${cause}`);
		return fail(502, {
			problem: 'The expert stormed off mid-sentence. Try again in a moment.',
			favourite: await anyFromWall(db)
		});
	}

	const { kind, expert, correction } = verdict;
	if (kind !== 'joke') return { aside: correction };

	const id = await create(db, {
		claim,
		level,
		expert,
		correction,
		art: pickArt(expert),
		parentId,
		owner: visitor(event.cookies)
	});
	if (!id) error(404);
	redirect(303, `/${id}`);
}
