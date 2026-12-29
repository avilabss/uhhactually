import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	/** A nanoid of 10 characters, so other addresses are a 404 without asking the database. */
	correction: (param) => (/^[\w-]{10}$/.test(param) ? param : undefined)
});
