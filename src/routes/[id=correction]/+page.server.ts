import { error, fail, redirect } from '@sveltejs/kit';
import { ask } from '#lib/server/ask.ts';
import { find, nerdsOf, remove, report, setNerd, setPublished } from '#lib/server/corrections.ts';
import { db } from '#lib/server/db/index.ts';
import { admit } from '#lib/server/limits.ts';
import { address, knownVisitor, visitor } from '#lib/server/visitor.ts';
import type { Actions, PageServerLoad } from './$types';

async function findOr404(id: string) {
	const correction = await find(db, id);
	if (!correction) error(404);
	return correction;
}

export const load: PageServerLoad = async ({ params, cookies }) => {
	const correction = await findOr404(params.id);
	const me = knownVisitor(cookies);
	const [nerds, parent] = await Promise.all([
		nerdsOf(db, correction.id, me),
		correction.parentId ? find(db, correction.parentId) : undefined
	]);
	// Publishing a reply must not publish the link-only correction it replies to.
	const showParent = parent && (parent.publishedAt || !correction.publishedAt);
	return {
		id: correction.id,
		claim: correction.claim,
		correction: correction.correction,
		expert: correction.expert,
		art: correction.art,
		parentId: showParent ? parent.id : undefined,
		published: correction.publishedAt !== null,
		mine: me !== undefined && correction.owner === me,
		nerds
	};
};

export const actions: Actions = {
	nerd: async (event) => {
		const { id } = await findOr404(event.params.id);
		if ((await admit(db, 'nerd', address(event))) !== 'ok')
			return fail(429, { problem: 'Your glasses can’t go any higher today.' });
		const on = (await event.request.formData()).get('on') === 'true';
		await setNerd(db, id, visitor(event.cookies), on);
	},

	reply: async (event) => {
		const { id, correction, level } = await findOr404(event.params.id);
		return ask(event, correction, level, id);
	},

	publish: async ({ params, cookies, request }) => {
		const on = (await request.formData()).get('on') === 'true';
		await setPublished(db, params.id, visitor(cookies), on);
	},

	remove: async ({ params, cookies }) => {
		await remove(db, params.id, visitor(cookies));
		redirect(303, '/');
	},

	report: async (event) => {
		const { id } = await findOr404(event.params.id);
		if ((await admit(db, 'report', address(event))) !== 'ok')
			return fail(429, { problem: 'That’s enough reports for one day.' });
		await report(db, id, address(event));
		return { reported: true };
	}
};
