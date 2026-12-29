<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import Wordmark from './Wordmark.svelte';

	/** One room of the gallery. Without a wall of its own it's the pink entrance hall. */
	let { wall, children }: { wall?: string; children: Snippet } = $props();

	// iPhones show the page's own background behind the status bar and the address bar.
	$effect(() => {
		document.documentElement.style.background = wall ?? '';
	});
</script>

<svelte:head>
	<meta name="theme-color" content={wall ?? '#f29c94'} />
</svelte:head>

<div class={['room', { gallery: wall }]} style:--wall={wall}>
	<header><Wordmark /></header>
	<main>{@render children()}</main>
	<footer><a href={resolve('/about')}>How this works, and the fine print</a></footer>
</div>

<style>
	.room {
		--on: var(--ink);
		display: grid;
		grid-template-rows: auto 1fr auto;
		gap: 1.5rem;
		min-height: 100dvh;
		padding: 1.4rem max(1.25rem, 50vw - 26rem) 1.6rem;
		background: var(--wall, var(--pink));
		color: var(--on);
	}

	.gallery {
		--on: #fff;
		--mark: #ffb7ae;
	}

	main {
		min-width: 0;
	}

	footer {
		margin-top: 1.5rem;
		font-size: 1rem;
	}
</style>
