<script lang="ts">
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Artwork from '#lib/components/Artwork.svelte';
	import Ask from '#lib/components/Ask.svelte';
	import Room from '#lib/components/Room.svelte';
	import Wall from '#lib/components/Wall.svelte';
	import { EXAMPLE, type Level, levels } from '#lib/levels.ts';
	import { SITE } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let level = $state<Level>(untrack(() => form?.level) ?? 'smug');
	const description =
		'Paste something a friend said. An expert will correct it: technically true, completely beside the point.';
</script>

<svelte:head>
	<title>uhhactually: correct your friends</title>
	<meta name="description" content={description} />
	<!-- However the list is sorted, its beginning is the home page: sorting leaves nothing out, so today's
	     pages lead to every correction. The later pages keep an address of their own, because a search
	     engine finds the corrections on them only there. -->
	<link
		rel="canonical"
		href="{SITE}/{data.from ? `?top=${data.wall.span}&from=${data.from}` : ''}"
	/>
	<meta property="og:title" content="What did they say this time?" />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{SITE}/" />
	<meta property="og:image" content="{page.url.origin}/card.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<Room wall={levels[level].wall}>
	<div class="hero">
		<p class="bubble">{EXAMPLE}</p>
		<div class="art">
			<!-- All three are there from the start, so that changing between them never waits. -->
			{#each Object.entries(levels) as [name, { art }] (name)}
				<div class={{ shown: name === level }} aria-hidden={name !== level}>
					<Artwork id={art} glasses="slipping" />
				</div>
			{/each}
		</div>
		<div class="says">
			{#each Object.entries(levels) as [name, { says }] (name)}
				<p class={{ shown: name === level }}>{says}</p>
			{/each}
		</div>
		<div class="ask">
			{#if form?.aside}
				<p class="aside" role="status">{form.aside}</p>
			{/if}
			<Ask bind:level heading="h1" result={form} />
		</div>
	</div>

	{#snippet lobby()}
		{#key data.wall}<Wall first={data.wall} />{/key}
	{/snippet}
</Room>

<style>
	/* The example looks like the entries of the list below. On a phone the picture stays small, so that
	   the box is on the first screen of most. */
	.hero {
		display: grid;
		grid-template:
			'art bubble' auto
			'art says' 1fr
			'ask ask' auto / 9rem 1fr;
		gap: 0.6rem 1rem;
		padding-bottom: 0.8rem;
	}

	.bubble {
		grid-area: bubble;
		padding: 0.4rem 0.75rem;
		font-size: 1.1rem;
	}

	.art {
		--art-ratio: 1;
		grid-area: art;
		align-self: start;
	}

	.art,
	.says {
		display: grid;
	}

	.art > div,
	.says > p {
		grid-area: 1 / 1;
		visibility: hidden;
	}

	.art > div {
		transform-origin: 50% -3rem;
	}

	.art > .shown {
		visibility: visible;
		animation: swing 1.4s ease-out;
	}

	.says {
		grid-area: says;
		font: 700 1.2rem/1.25 var(--sans);
	}

	/* Once the picture has mostly swung out, as on the page of a correction. */
	.says > .shown {
		visibility: visible;
		animation: say 0.3s 0.5s ease-out backwards;
	}

	@keyframes say {
		from {
			opacity: 0;
		}
	}

	.ask {
		grid-area: ask;
		margin-top: 0.4rem;
	}

	.hero :global(h1) {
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
			grid-template:
				'bubble ask' auto
				'art ask' auto
				'says ask' 1fr / 17rem 1fr;
			gap: 0.9rem 2.6rem;
			padding-bottom: 1.5rem;
		}

		.ask {
			margin-top: 0;
		}

		.hero :global(h1) {
			font-size: 3.4rem;
		}
	}
</style>
