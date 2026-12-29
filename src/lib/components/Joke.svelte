<script lang="ts">
	/**
	 * Arrives with timing: “Uhh, actually,” once the picture hangs, a pause, then the rest word by
	 * word. In seconds, set by eye: a little faster than people read, so nobody waits for a word.
	 */
	let { text }: { text: string } = $props();

	const words = $derived(text.split(' '));
	const delay = (index: number) => (index < 2 ? 0.5 + index * 0.2 : 1.3 + (index - 2) * 0.055);
</script>

<h1>
	{#each words as word, index (index)}
		<span style:animation-delay="{delay(index)}s">{`${word} `}</span>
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
