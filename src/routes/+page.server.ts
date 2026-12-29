import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { CLAIM_MAX, levelNames } from '#lib/levels.ts';
import { whoNames } from '#lib/who.ts';
import { ask } from '#lib/server/ask.ts';
import { wall } from '#lib/server/corrections.ts';
import { db } from '#lib/server/db/index.ts';
import { partOfWall } from '#lib/server/part-of-wall.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => ({ wall: await wall(db, partOfWall(url)) });

const form = z.object({
	claim: z
		.string()
		.transform((claim) => claim.replace(/\s+/g, ' ').trim())
		.pipe(
			z
				.string()
				.min(2, 'Say something first. Anything. That’s the whole deal.')
				.max(CLAIM_MAX, `Uhh, actually, that’s a speech. Keep it under ${CLAIM_MAX} characters.`)
		),
	level: z.enum(levelNames),
	// Missing from a page that was open since before the site asked.
	who: z.enum(whoNames).default('someone')
});

export const actions: Actions = {
	default: async (event) => {
		const sent = Object.fromEntries(await event.request.formData());
		const parsed = form.safeParse(sent);
		if (!parsed.success)
			return fail(400, {
				claim: String(sent.claim ?? ''),
				level: form.shape.level.safeParse(sent.level).data,
				who: form.shape.who.safeParse(sent.who).data,
				problem: parsed.error.issues[0].message
			});
		const { claim, level, who } = parsed.data;
		return ask(event, claim, level, who);
	}
};
