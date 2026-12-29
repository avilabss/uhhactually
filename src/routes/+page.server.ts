import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { CLAIM_MAX, levelNames } from '#lib/levels.ts';
import { whoNames } from '#lib/who.ts';
import { ask } from '#lib/server/ask.ts';
import { cleanPicture } from '#lib/server/picture.ts';
import { wall } from '#lib/server/corrections.ts';
import { db } from '#lib/server/db/index.ts';
import { partOfWall } from '#lib/server/part-of-wall.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => ({ wall: await wall(db, partOfWall(url)) });

const claim = z
	.string()
	.transform((claim) => claim.replace(/\s+/g, ' ').trim())
	.pipe(
		z
			.string()
			.min(2, 'Say something first. Anything. That’s the whole deal.')
			.max(CLAIM_MAX, `Uhh, actually, that’s a speech. Keep it under ${CLAIM_MAX} characters.`)
	);

const form = z.object({
	level: z.enum(levelNames),
	// Missing from a page that was open since before the site asked.
	who: z.enum(whoNames).default('someone')
});

export const actions: Actions = {
	default: async (event) => {
		const sent = Object.fromEntries(await event.request.formData());
		const { screenshot } = sent;
		const how = form.safeParse(sent);
		const level = how.data?.level;
		const who = how.data?.who;
		if (screenshot instanceof File) {
			const picture = await cleanPicture(screenshot);
			if (!picture || !level || !who)
				return fail(400, {
					level,
					who,
					problem: 'That picture didn’t arrive in one piece. Try again.'
				});
			return ask(event, { picture }, level, who);
		}
		const said = claim.safeParse(sent.claim);
		if (!said.success || !level || !who)
			return fail(400, {
				claim: String(sent.claim ?? ''),
				level,
				who,
				problem: said.error?.issues[0].message ?? 'Something went missing on the way. Try again.'
			});
		return ask(event, { claim: said.data }, level, who);
	}
};
