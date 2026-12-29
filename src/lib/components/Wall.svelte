<script lang="ts">
	import { snapshot } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { navigating } from '$app/state';
	import { tick, untrack } from 'svelte';
	import { experts } from '#lib/experts.ts';
	import { formatNerds } from '#lib/nerds.ts';
	import type { WallPage } from '#lib/server/corrections.ts';
	import Artwork from './Artwork.svelte';
	import Glasses from './Glasses.svelte';

	/** The corrections everyone can see: a page of them, and more as you scroll. */
	let { first }: { first: WallPage } = $props();

	/** After this many more it waits to be asked, or nobody would ever reach the fine print. */
	const PAGES_BY_ITSELF = 5;

	let { entries, next } = $state(untrack(() => ({ ...first })));
	let pages = $state(0);
	let loading = $state(false);
	let failed = $state(false);
	let opened = $state<string>();

	// Going back finds the list as it was, and the place in it. SvelteKit scrolls before the list has
	// grown again, and restores on a reload too, when people want to see what's new.
	snapshot({
		id: 'wall',
		capture: () => ({ entries: $state.snapshot(entries), next, pages, scroll: scrollY }),
		restore: async (saved) => {
			if (navigating.type !== 'popstate') return;
			({ entries, next, pages } = saved);
			await tick();
			scrollTo(0, saved.scroll);
		}
	});

	async function more() {
		if (loading || next === undefined) return;
		loading = true;
		try {
			const response = await fetch(`${resolve('/wall')}?from=${next}`);
			if (!response.ok) throw new Error(String(response.status));
			const page: WallPage = await response.json();
			const known = new Set(entries.map((entry) => entry.id));
			entries.push(...page.entries.filter((entry) => !known.has(entry.id)));
			next = page.next;
			pages++;
			failed = false;
		} catch {
			// Offline, most likely. The button is there to try again.
			failed = true;
		}
		loading = false;
	}

	function whenNear(link: HTMLElement) {
		if (failed || pages >= PAGES_BY_ITSELF) return;
		// Two screens ahead, so most people never see it load.
		const observer = new IntersectionObserver(
			([{ isIntersecting }]) => isIntersecting && void more(),
			{ rootMargin: '1200px' }
		);
		observer.observe(link);
		return () => observer.disconnect();
	}
</script>

<section id="wall">
	<h2>Most insufferable today</h2>
	<ol>
		{#each entries as entry (entry.id)}
			<li>
				<a
					href={resolve('/[id=correction]', { id: entry.id })}
					style:--wall={experts[entry.expert].wall}
					onclick={() => (opened = entry.id)}
				>
					<span class="art"><Artwork id={entry.art} thumb travels={opened === entry.id} /></span>
					<span class="bubble">{entry.claim}</span>
					<span class="joke">{entry.correction}</span>
					<span class="by">
						{entry.expert}
						{#if entry.nerds}<span class="nerds"><Glasses />{formatNerds(entry.nerds)}</span>{/if}
					</span>
				</a>
			</li>
		{/each}
	</ol>
	{#if next !== undefined}
		{#key pages}
			<a
				class="button"
				href="{resolve('/')}?from={next}#wall"
				onclick={(event) => {
					event.preventDefault();
					void more();
				}}
				{@attach whenNear}
			>
				{loading ? 'Fetching more…' : failed ? 'That didn’t load. Try again' : 'More of these'}
			</a>
		{/key}
	{/if}
	<p>One like is one millinerd. Uhh, actually, that should be one nerd.</p>
</section>

<style>
	ol {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
		gap: 1rem;
		margin: 1rem 0 1.4rem;
		padding: 0;
		list-style: none;
	}

	li a {
		display: grid;
		grid-template-columns: 5rem 1fr;
		grid-template-rows: auto 1fr auto;
		gap: 0.6rem 1rem;
		height: 100%;
		padding: 1rem;
		border-radius: 12px;
		background: var(--wall);
		box-shadow: 0 5px 0 color-mix(in srgb, var(--wall), #000 45%);
		color: #fff;
		text-decoration: none;
		transition:
			transform 0.09s,
			box-shadow 0.09s;
	}

	li a:active {
		transform: translateY(4px);
		box-shadow: 0 1px 0 color-mix(in srgb, var(--wall), #000 45%);
	}

	.art {
		grid-row: 1 / 3;
		transform-origin: 50% -1rem;
	}

	/* Newly hung: the pictures still swing as they come into view, where the browser can do that. */
	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.art {
				animation: swing linear both;
				animation-timeline: view();
				animation-range: entry 0% cover 30%;
			}
		}
	}

	li a:hover .art {
		rotate: -3deg;
	}

	.bubble {
		padding: 0.4rem 0.75rem;
		font-size: 1.1rem;
	}

	.joke {
		font: 700 1.2rem/1.25 var(--sans);
		overflow-wrap: anywhere;
	}

	.by {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		font-size: 1rem;
	}

	.nerds {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 800;
		font-variant-numeric: lining-nums;
	}

	.nerds :global(svg) {
		width: 30px;
		height: 14px;
	}

	p {
		margin-top: 1rem;
	}
</style>
