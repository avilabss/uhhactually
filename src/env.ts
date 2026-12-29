import { building } from '$app/env';
import { defineEnvVars } from '@sveltejs/kit/env';

// The build runs without secrets; a server that starts without them must not.
const required = (value: string | undefined) => {
	if (!value && !building) throw new Error('must be set, see .env.example');
	return value ?? '';
};

export const variables = defineEnvVars({
	DATABASE_URL: { schema: required, description: 'Postgres connection string' },
	VISITOR_SECRET: {
		schema: required,
		description: 'Keys the hashes that stand in for IP addresses and visitor cookies'
	},
	// 500 is about $1.85 a day at $0.0037 each, and $6.30 if every answer used all its tokens.
	DAILY_CORRECTIONS: {
		schema: (value) => {
			const limit = Number(value || 500);
			// Anything else would quietly switch the limit off.
			if (!Number.isInteger(limit) || limit < 0) throw new Error('must be a whole number');
			return limit;
		},
		description: 'Corrections the whole site may ask the AI for in 24 hours'
	},
	AI_GATEWAY_API_KEY: {
		schema: (value) => value || undefined,
		description: 'Vercel AI Gateway key; a deployment on Vercel signs in without one'
	},
	AI_GATEWAY_BASE_URL: {
		schema: (value) => value || undefined,
		description: "Replaces Vercel's AI Gateway address; the browser tests point it at a stand-in"
	}
});
