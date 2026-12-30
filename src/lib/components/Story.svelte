<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { Told } from '#lib/story.ts';
	import { storyTimes } from '#lib/timing.ts';
	import Problem from './Problem.svelte';

	/** Makes a film of a correction for Instagram, TikTok and the like. */
	let { told }: { told: Told } = $props();

	const id = $props.id();

	/** In seconds. Every app takes a minute in one piece, and every joke fits in one. */
	const lengths = { 15: '15 seconds', 30: '30 seconds', 60: 'A minute' };
	const enough = $derived(
		storyTimes(told.chat?.map(({ text }) => text) ?? [told.claim], told.correction).enough
	);

	let choosing = $state(false);
	let progress = $state<number>();
	let failed = $state(false);
	let story = $state<{ file: File; url: string; shares: boolean }>();
	const noun = $derived(story?.file.type.startsWith('image/') ? 'picture' : 'video');

	const leaving = new AbortController();
	onDestroy(() => {
		leaving.abort();
		if (story) URL.revokeObjectURL(story.url);
	});

	async function make(seconds: number) {
		choosing = false;
		failed = false;
		progress = 0;
		// A minute of film can take longer than a phone waits before it turns itself off, and then the
		// filming stops. Refused when the battery is low.
		const awake = await navigator.wakeLock?.request('screen').catch(() => undefined);
		try {
			// About as big as the rest of the page together, so only for who asks.
			const { makeStory } = await import('#lib/story.ts');
			const file = await makeStory(told, seconds, (part) => (progress = part), leaving.signal);
			if (leaving.signal.aborted) return;
			story = {
				file,
				url: URL.createObjectURL(file),
				shares: Boolean(navigator.canShare?.({ files: [file] }))
			};
		} catch (cause) {
			if (leaving.signal.aborted) return;
			console.error(cause);
			failed = true;
		} finally {
			awake?.release();
			progress = undefined;
		}
	}

	function again() {
		URL.revokeObjectURL(story!.url);
		story = undefined;
		choosing = true;
	}

	// Browsers only open the share sheet right after a tap, and making the film takes too long for
	// that. Hence a second button. Without the link: with one, Instagram isn't offered.
	const share = () =>
		// Rejects when the person closes the share sheet, which is their right.
		navigator.share({ files: [story!.file] }).catch(() => {});
</script>

<!-- Next to another button, so what comes out of it goes below, over the full width. -->
{#snippet save(look: string)}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- a file in memory, not a page -->
	<a class={['button', look]} href={story!.url} download={story!.file.name}>
		Save the {noun}
		{#if look === 'split'}<small>It’s in the can</small>{/if}
	</a>
{/snippet}

{#if !story}
	<button
		type="button"
		class="button quiet split"
		style:--done="{(progress ?? 0) * 100}%"
		disabled={progress !== undefined}
		aria-expanded={choosing}
		onclick={() => (choosing = !choosing)}
	>
		{progress === undefined ? 'Make it a story' : `Filming… ${Math.round(progress * 100)}%`}
		<small>{progress === undefined ? 'and post it' : 'Quiet on set'}</small>
	</button>
	{#if choosing}
		<div class="below" role="group" aria-labelledby="{id}-lengths">
			<p id="{id}-lengths">How long should it play?</p>
			<div class="lengths">
				{#each Object.entries(lengths) as [seconds, text] (seconds)}
					{#if Number(seconds) >= enough}
						<button type="button" class="button" onclick={() => make(Number(seconds))}>
							{text}
						</button>
					{/if}
				{/each}
			</div>
		</div>
	{/if}
	{#if failed}
		<div class="below"><Problem problem="The camera jammed. Try again in a moment." /></div>
	{/if}
{:else}
	{#if story.shares}
		<button type="button" class="button split" onclick={share}>
			Share the {noun}
			<small>It’s in the can</small>
		</button>
	{:else}
		{@render save('split')}
	{/if}
	<div class="below">
		{#if noun === 'video'}
			<!-- It has no sound, and the page above says the same. -->
			<video src={story.url} autoplay muted loop playsinline controls aria-label="The video"
			></video>
		{:else}
			<img src={story.url} alt="The claim and its correction, one above the other" />
		{/if}
		{#if story.shares}{@render save('quiet')}{/if}
		{#if noun === 'video'}
			<button type="button" class="link" onclick={again}>Change how long it plays</button>
		{/if}
	</div>
{/if}

<style>
	.below {
		grid-column: 1 / -1;
		display: grid;
		gap: 0.8rem;
	}

	.below p {
		font-weight: 800;
	}

	.lengths {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		gap: 0.6rem;
	}

	.lengths button {
		padding-inline: 0.3rem;
		font-size: 1.1rem;
	}

	video,
	img {
		justify-self: center;
		width: min(100%, 15rem);
		aspect-ratio: 9 / 16;
		border-radius: 12px;
		box-shadow: 0 16px 22px -10px rgb(20 5 12 / 0.6);
	}

	/* Fills up from the left while it films. */
	button:disabled {
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--face), #fff 35%) var(--done),
			var(--face) 0
		);
	}
</style>
