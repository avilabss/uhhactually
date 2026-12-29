import { SvelteMap } from 'svelte/reactivity';

/**
 * How many nerds each correction had when this visitor last looked at its page, their own included.
 * For the list they go back to, which can be older than that. Only filled in the browser.
 */
export const seenNerds = new SvelteMap<string, number>();
