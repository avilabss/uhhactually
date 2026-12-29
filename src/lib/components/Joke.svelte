<script lang="ts">
	import { wordDelay } from '#lib/timing.ts';

	let { text }: { text: string } = $props();

	const words = $derived(text.split(' '));
	/** In seconds: by then the picture hangs. */
	const START = 0.5;
</script>

<h1>
	{#each words as word, index (index)}
		<span style:animation-delay="{START + wordDelay(index)}s">{`${word} `}</span>
	{/each}
</h1>

<style>
	h1 {
		font-size: 1.85rem;
		line-height: 1.12;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}

	span {
		animation: say 0.22s ease-out backwards;
	}

	@keyframes say {
		from {
			opacity: 0;
		}
	}

	@media (min-width: 44rem) {
		h1 {
			font-size: 2.1rem;
		}
	}
</style>
