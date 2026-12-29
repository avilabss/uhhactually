import { DAILY_CORRECTIONS } from '$app/env/private';
import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { pickArt } from '../art.ts';
import { RARE_ODDS, rareNames } from '../experts.ts';
import type { Level } from '../levels.ts';
import type { Who } from '../who.ts';
import { correct, type Verdict } from './corrector.ts';
import { anyFromWall, create } from './corrections.ts';
import { db } from './db/index.ts';
import { admit, PER_ADDRESS } from './limits.ts';
import { address, visitor } from './visitor.ts';
import { whereabouts } from './whereabouts.ts';

/**
 * Has a claim corrected and sends the visitor to its page. Returns only when there is no page to
 * go to: something went wrong, or the answer isn't a joke.
 */
export async function ask(event: RequestEvent, claim: string, level: Level, who: Who) {
	const admitted = await admit(db, 'correct', address(event), DAILY_CORRECTIONS);
	if (admitted === 'address')
		return fail(429, {
			claim,
			level,
			who,
			problem: `That’s your ${PER_ADDRESS.correct} corrections for today. Uhh, actually, most people stop at two.`
		});
	if (admitted === 'site')
		return fail(503, {
			claim,
			level,
			who,
			problem: 'The experts have corrected enough people for one day. They’ll be back tomorrow.',
			favourite: await anyFromWall(db)
		});

	const as =
		Math.random() * RARE_ODDS < 1
			? rareNames[Math.floor(Math.random() * rareNames.length)]
			: undefined;
	let verdict: Verdict;
	try {
		verdict = await correct({ claim, level, who, as, ...whereabouts(event.request.headers) });
	} catch (cause) {
		// Only the message: the error's fields hold what the visitor wrote, and we promise not to keep it.
		console.error(`No correction from the AI: ${cause}`);
		return fail(502, {
			claim,
			level,
			who,
			problem: 'The expert stormed off mid-sentence. Try again in a moment.',
			favourite: await anyFromWall(db)
		});
	}

	const { kind, correction, mood, otherMood } = verdict;
	if (kind !== 'joke') return { aside: correction };
	// The AI only names common experts; for a rare one its choice doesn't matter.
	const expert = as ?? verdict.expert;

	const id = await create(db, {
		claim,
		expert,
		correction,
		art: pickArt(expert, [mood, otherMood]),
		owner: visitor(event.cookies)
	});
	redirect(303, `/${id}`);
}
