<script lang="ts">
	import { pickArt } from '#lib/art.ts';
	import { expertNames, experts, wallOf } from '#lib/experts.ts';
	import Artwork from './Artwork.svelte';

	/** Fills the seconds an answer takes: the experts pass by, each busy in their own way. */
	let { claim, picture }: { claim?: string; picture?: string } = $props();

	const queue = expertNames
		.map((name) => ({ name, art: pickArt(name), order: Math.random() }))
		.sort((a, b) => a.order - b.order);
	let turn = $state(0);
	const expert = $derived(queue[turn % queue.length]);

	$effect(() => {
		// One expert is enough for people who asked for less movement.
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Long enough to read the line, so three or four of them pass.
		const timer = setInterval(() => turn++, 1200);
		return () => clearInterval(timer);
	});
</script>

<div class="cover" style:--wall={wallOf(expert.name)}>
	<p class="hidden" role="status">Consulting an expert…</p>
	<div class="stage" aria-hidden="true">
		{#if picture}
			<img src={picture} alt="" />
		{:else}
			<p class="bubble">{claim}</p>
		{/if}
		{#key turn}
			<div class="art"><Artwork id={expert.art} glasses="up" travels /></div>
			<p class="busy"><strong>{expert.name}</strong> {experts[expert.name].busy}…</p>
		{/key}
	</div>
</div>

<style>
	.cover {
		position: fixed;
		inset: 0;
		z-index: 1;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: var(--wall);
		color: #fff;
		transition: background-color 0.35s;
		animation: arrive 0.25s;
	}

	/* Only one frame can fly to the next page, and it's the one in front. */
	:global(body:has(.cover) .travels:not(.cover *)) {
		view-transition-name: none;
	}

	.hidden {
		position: absolute;
		clip-path: inset(50%);
	}

	.stage {
		display: grid;
		justify-items: center;
		gap: 1.5rem;
		padding: 1.25rem;
		text-align: center;
	}

	img {
		max-width: 60%;
		height: 22dvh;
		border-radius: 12px;
		object-fit: cover;
		object-position: bottom;
	}

	.art {
		--art-ratio: 1;
		/* Leaves room above and below for the claim and the line, also on a phone held sideways. */
		width: min(17rem, 44dvh);
		transform-origin: 50% -3rem;
		animation: swing 1.1s ease-out;
	}

	.busy {
		/* Three lines, so the picture doesn't jump when one expert has more to say. */
		min-height: 5.6rem;
		max-width: 20rem;
		font: 900 1.75rem/1.05 var(--serif);
	}

	@keyframes arrive {
		from {
			opacity: 0;
		}
	}
</style>
