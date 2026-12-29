<script lang="ts">
	import type { Line } from '#lib/chat.ts';

	// What the AI blacked out, on its own at the odd places.
	const parts = (text: string) => text.split(/(█+)/);

	/** What was said, ending in the line that got corrected. */
	let { lines, small = false }: { lines: Line[]; small?: boolean } = $props();
</script>

{#each lines as { mine, text }, index (index)}
	<span class={['bubble', { mine, small, before: index < lines.length - 1 }]}>
		{#each parts(text) as part, at (at)}{#if at % 2}<span
					class="hidden"
					role="img"
					aria-label="(hidden)"
				></span>{:else}{part}{/if}{/each}
	</span>
{/each}

<style>
	.bubble {
		display: block;
	}

	/* Drawn, because few fonts have a black bar and those that do don't agree on its size. */
	.hidden {
		display: inline-block;
		width: 2.4em;
		height: 0.95em;
		border-radius: 3px;
		background: currentcolor;
		vertical-align: -0.12em;
	}

	.mine {
		justify-self: end;
		border-radius: 18px 18px 4px 18px;
		background: color-mix(in srgb, var(--wall), #fff 80%);
	}

	.small {
		padding: 0.4rem 0.75rem;
		font-size: 1.1rem;
	}

	.before {
		max-width: 85%;
		padding: 0.45rem 0.8rem;
		font-size: 1.05rem;
	}

	/* In a list, one long message shouldn't push the joke off the screen. */
	.small.before {
		display: -webkit-box;
		overflow: hidden;
		font-size: 0.95rem;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
</style>
