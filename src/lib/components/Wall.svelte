<script lang="ts">
	import { replaceState, snapshot } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { navigating } from '$app/state';
	import { onDestroy, tick, untrack } from 'svelte';
	import { wallOf } from '#lib/experts.ts';
	import { formatNerds } from '#lib/nerds.ts';
	import { seenNerds } from '#lib/seen-nerds.ts';
	import type { WallPage } from '#lib/server/corrections.ts';
	import { type Span, spans } from '#lib/spans.ts';
	import Artwork from './Artwork.svelte';
	import Chat from './Chat.svelte';
	import Choice from './Choice.svelte';
	import Glasses from './Glasses.svelte';
	import Problem from './Problem.svelte';

	/** The corrections everyone can see: a page of them, and more as you scroll. */
	let { first }: { first: WallPage } = $props();

	/** After this many more it waits to be asked, or nobody would ever reach the fine print. */
	const PAGES_BY_ITSELF = 5;

	const labels = Object.fromEntries(
		Object.entries(spans).map(([name, { label }]) => [name, label])
	) as Record<Span, string>;

	let { span, entries, next } = $state(untrack(() => ({ ...first })));
	/** Runs ahead of `span` until that list is here. */
	let picked = $state(untrack(() => span));
	let pages = $state(0);
	let loading = $state(false);
	let failed = $state(false);
	let stuck = $state(false);
	let opened = $state<string>();

	/** Newer than what the visitor saw. An answer that's still on its way to them is set after this. */
	function fresh(page: WallPage) {
		for (const { id } of page.entries) seenNerds.delete(id);
	}
	// On the way back `first` gives way to the list as it was.
	if (navigating.type !== 'popstate') untrack(() => fresh(first));

	// Going back finds the list as it was, and the place in it. SvelteKit scrolls before the list has
	// grown again, and restores on a reload too, when people want to see what's new.
	snapshot({
		id: 'wall',
		capture: () => ({ span, entries: $state.snapshot(entries), next, pages, scroll: scrollY }),
		restore: async (saved) => {
			if (navigating.type !== 'popstate') return;
			({ span, entries, next, pages } = saved);
			picked = span;
			await tick();
			scrollTo(0, saved.scroll);
		}
	});

	let asked = 0;
	function forget() {
		asked++;
		loading = false;
	}
	// What arrives after someone left must not touch the next page's address.
	onDestroy(forget);
	/** Nothing when it failed, or when something else was asked for meanwhile. */
	async function load(span: Span, from: number): Promise<WallPage | undefined> {
		const mine = ++asked;
		loading = true;
		failed = stuck = false;
		try {
			const response = await fetch(`${resolve('/wall')}?top=${span}&from=${from}`);
			if (!response.ok) throw new Error(String(response.status));
			const page: WallPage = await response.json();
			if (mine === asked) return page;
		} catch {
			// Offline, most likely.
			if (mine === asked) failed = true;
		} finally {
			if (mine === asked) loading = false;
		}
	}

	async function more() {
		if (loading || next === undefined) return;
		const page = await load(span, next);
		if (!page) return;
		fresh(page);
		for (const entry of page.entries) {
			const known = entries.find(({ id }) => id === entry.id);
			if (known) known.nerds = entry.nerds;
			else entries.push(entry);
		}
		next = page.next;
		pages++;
	}

	async function change(to: Span) {
		const page = await load(to, 0);
		if (page) {
			fresh(page);
			({ span, entries, next } = page);
			pages = 0;
			// For a reload, and for sending someone this list.
			replaceState(resolve(`/?top=${span}`), {});
		} else if (failed) {
			picked = span;
			failed = false;
			stuck = true;
		}
	}

	// Not on the list's own event, which is missed when someone picks before the page is ready.
	$effect(() => {
		const to = picked;
		untrack(() => {
			// Back to the list that's still here, before the other one came.
			if (to === span) forget();
			else void change(to);
		});
	});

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
	<form action="{resolve('/')}#wall">
		<h2>
			Most insufferable
			<Choice name="top" label="Since when?" options={labels} bind:value={picked} />
		</h2>
		<noscript><button class="link">Show</button></noscript>
	</form>
	{#if stuck}<Problem problem="That list didn’t load. Try again in a moment." />{/if}
	<ol class={{ old: picked !== span }}>
		{#each entries as entry (entry.id)}
			{const nerds = $derived(seenNerds.get(entry.id) ?? entry.nerds)}
			<li>
				<a
					href={resolve('/[id=correction]', { id: entry.id })}
					style:--wall={wallOf(entry.expert)}
					onclick={() => (opened = entry.id)}
				>
					<span class="art"><Artwork id={entry.art} thumb travels={opened === entry.id} /></span>
					{#if entry.chat}
						<!-- With the message before it, or an “ok” says nothing. -->
						<span class="chat"><Chat lines={entry.chat.slice(-2)} small /></span>
					{:else}
						<span class="bubble">{entry.claim}</span>
					{/if}
					<span class="joke">{entry.correction}</span>
					<span class="by">
						{entry.expert}
						{#if nerds}<span class="nerds"><Glasses />{formatNerds(nerds)}</span>{/if}
					</span>
				</a>
			</li>
		{/each}
	</ol>
	{#if next !== undefined}
		{#key `${span} ${pages}`}
			<a
				class="button"
				href="{resolve('/')}?top={span}&from={next}#wall"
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
		transition: opacity 0.2s;
	}

	/* While the list that was picked is on its way. */
	.old {
		opacity: 0.5;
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

	.chat {
		display: grid;
		gap: 0.3rem;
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
