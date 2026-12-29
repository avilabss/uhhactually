import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			csp: { directives: { 'script-src': ['self'], 'object-src': ['none'], 'base-uri': ['self'] } }
		})
	],
	// Otherwise every page carries the small pictures of the whole catalog in its script.
	build: { assetsInlineLimit: 0 },
	test: { include: ['src/**/*.test.ts'] }
});
