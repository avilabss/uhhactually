import { DAILY_CORRECTIONS } from '$app/env/private';
import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { pickArt } from '../art.ts';
import { RARE_ODDS, rareNames } from '../experts.ts';
import type { Line } from '../chat.ts';
import { CLAIM_MAX, type Level } from '../levels.ts';
import type { Who } from '../who.ts';
import { clip } from './clip.ts';
import { type ChatVerdict, correct, correctChat, type Verdict } from './corrector.ts';
import { anyFromWall, create } from './corrections.ts';
import { db } from './db/index.ts';
import { admit, PER_ADDRESS } from './limits.ts';
import { cleanPicture } from './picture.ts';
import { address, visitor } from './visitor.ts';
import { whereabouts } from './whereabouts.ts';

/**
 * Has a claim, or the picture of a chat, corrected and sends the visitor to its page. Returns only
 * when there is no page to go to: something went wrong, or the answer isn't a joke.
 */
export async function ask(
	event: RequestEvent,
	said: { claim: string } | { screenshot: File },
	level: Level,
	who: Who
) {
	const typed = 'claim' in said ? said.claim : undefined;
	const admitted = await admit(db, 'correct', address(event), DAILY_CORRECTIONS);
	if (admitted === 'address')
		return fail(429, {
			claim: typed,
			level,
			who,
			problem: `That’s your ${PER_ADDRESS.correct} corrections for today. Uhh, actually, most people stop at two.`
		});
	if (admitted === 'site')
		return fail(503, {
			claim: typed,
			level,
			who,
			problem: 'The experts have corrected enough people for one day. They’ll be back tomorrow.',
			favourite: await anyFromWall(db)
		});

	// After the limits, since it takes the server some work.
	const picture = 'screenshot' in said ? await cleanPicture(said.screenshot) : undefined;
	if ('screenshot' in said && !picture)
		return fail(400, {
			level,
			who,
			problem: 'That picture didn’t arrive in one piece. Try again.'
		});

	const as =
		Math.random() * RARE_ODDS < 1
			? rareNames[Math.floor(Math.random() * rareNames.length)]
			: undefined;
	let verdict: Verdict | ChatVerdict;
	try {
		const question = { level, who, as, ...whereabouts(event.request.headers) };
		verdict =
			'claim' in said
				? await correct({ claim: said.claim, ...question })
				: await correctChat(question, picture!);
	} catch (cause) {
		// Only the message: the error's fields hold what the visitor wrote, and we promise not to keep it.
		console.error(`No correction from the AI: ${cause}`);
		return fail(502, {
			claim: typed,
			level,
			who,
			problem: 'The expert stormed off mid-sentence. Try again in a moment.',
			favourite: await anyFromWall(db)
		});
	}

	const { kind, correction, mood, otherMood } = verdict;
	// Two bars in a row were one name.
	const chat: Line[] | undefined =
		'chat' in verdict
			? verdict.chat
					.map(({ mine, text }) => ({
						mine,
						text: clip(text.trim().replace(/█+( █+)+/g, '███'), CLAIM_MAX)
					}))
					.filter(({ text }) => text)
			: undefined;
	const claim = typed ?? chat?.at(-1)?.text;
	if (kind === 'unreadable' || (kind === 'joke' && !claim))
		return fail(422, {
			level,
			who,
			problem:
				'The expert can’t read anyone being wrong in that. Crop it to the messages and try again.'
		});
	if (kind !== 'joke') return { aside: correction };
	// The AI only names common experts; for a rare one its choice doesn't matter.
	const expert = as ?? verdict.expert;

	const id = await create(db, {
		claim: claim!,
		chat,
		expert,
		correction,
		art: pickArt(expert, [mood, otherMood]),
		owner: visitor(event.cookies)
	});
	redirect(303, `/${id}`);
}
