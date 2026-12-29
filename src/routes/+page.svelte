<script lang="ts">
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Artwork from '#lib/components/Artwork.svelte';
	import Ask from '#lib/components/Ask.svelte';
	import Room from '#lib/components/Room.svelte';
	import Wall from '#lib/components/Wall.svelte';
	import { type Level, levels } from '#lib/levels.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let level = $state<Level>(untrack(() => form?.level) ?? 'smug');
	const description =
		'Paste something a friend said. An expert will correct it: technically true, completely beside the point.';
</script>

<svelte:head>
	<title>uhhactually: say something, we’ll correct it</title>
	<meta name="description" content={description} />
	<meta property="og:title" content="Say something. We’ll correct it." />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={page.url.origin} />
	<meta property="og:image" content="{page.url.origin}/card.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<Room wall={levels[level].wall}>
	<div class="hero">
		<div class="art">
			<!-- All three are there from the start, so that changing between them never waits. -->
			{#each Object.entries(levels) as [name, { art }] (name)}
				<div class={{ shown: name === level }} aria-hidden={name !== level}>
					<Artwork id={art} glasses="slipping" />
				</div>
			{/each}
		</div>
		<div>
			{#if form?.aside}
				<p class="aside" role="status">{form.aside}</p>
			{:else}
				<h1>Say something. We’ll correct it.</h1>
			{/if}
			<Ask bind:level label="Correct me" result={form} />
		</div>
	</div>

	{#snippet lobby()}
		{#key data.wall}<Wall first={data.wall} />{/key}
	{/snippet}
</Room>

<style>
	.hero {
		display: grid;
		gap: 1.2rem;
		padding-bottom: 0.8rem;
	}

	.art {
		--art-ratio: 1;
		display: grid;
		width: min(62%, 15rem);
		margin: 0 auto;
	}

	.art > div {
		grid-area: 1 / 1;
		visibility: hidden;
		transform-origin: 50% -3rem;
	}

	.art > .shown {
		visibility: visible;
		animation: swing 1.4s ease-out;
	}

	h1 {
		margin-bottom: 1rem;
		font-size: 2.75rem;
	}

	.aside {
		margin-bottom: 1.2rem;
		padding: 1.15rem;
		background: #fff;
		color: var(--ink);
		font-size: 1.35rem;
	}

	@media (min-width: 44rem) {
		.hero {
			grid-template-columns: 17rem 1fr;
			gap: 2.6rem;
			align-items: center;
			padding-bottom: 1.5rem;
		}

		.art {
			--art-ratio: initial;
			width: 100%;
		}

		h1 {
			font-size: 3.4rem;
		}
	}
</style>
