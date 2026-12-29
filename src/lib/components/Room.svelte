<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import Wordmark from './Wordmark.svelte';

	type Props = {
		/** The wall's colour. Without one it's the pink of the lobby. */
		wall?: string;
		children: Snippet;
		/** What's in the lobby, below the wall. */
		lobby?: Snippet;
	};
	let { wall, children, lobby }: Props = $props();

	// iPhones show the page's own background behind the status bar and the address bar.
	$effect(() => {
		document.documentElement.style.background = wall ?? '';
	});
</script>

<svelte:head>
	<meta name="theme-color" content={wall ?? '#f29c94'} />
</svelte:head>

<div class="building">
	<div class={['room', { painted: wall }]} style:--wall={wall}>
		<header><Wordmark /></header>
		<main>{@render children()}</main>
		{#if !lobby}{@render footer()}{/if}
	</div>
	{#if lobby}
		<div class="room lobby">
			{@render lobby()}
			{@render footer()}
		</div>
	{/if}
</div>

{#snippet footer()}
	<footer>
		<a href={resolve('/about')}>How this works, and the fine print</a>
		<a class="credit" href="https://avilabs.net" target="_blank" rel="noopener">
			with
			<!-- Drawn with the pen that put the comma in the wordmark. -->
			<svg viewBox="0 0 24 21" role="img" aria-label="love">
				<path
					d="M12.6 19C5.5 14 2 10.4 2.2 6.6 2.4 1.6 9.6.6 12 6.4c2-5.6 9.4-5.4 9.9-.3.4 4-3.6 8.2-8.3 12"
				/>
			</svg>
			by avilabs
		</a>
	</footer>
{/snippet}

<style>
	.building {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
	}

	.room {
		--on: var(--ink);
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: 1.4rem max(1.25rem, 50vw - 26rem) 1.6rem;
		background: var(--wall, var(--pink));
		color: var(--on);
		transition: background-color 0.5s;
	}

	.painted {
		--on: #fff;
		--mark: #ffb7ae;
	}

	.room:last-child {
		flex: 1;
	}

	/* The skirting board along the bottom of the painted wall. */
	.lobby {
		padding-top: 2rem;
		border-top: 14px solid #fff;
		box-shadow: inset 0 3px 0 rgb(43 15 27 / 0.18);
	}

	main {
		min-width: 0;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
		margin-top: auto;
		padding-top: 1.5rem;
		font-size: 1rem;
	}

	.credit {
		font-weight: 700;
		text-decoration: none;
	}

	.credit:hover {
		text-decoration: underline;
	}

	svg {
		width: 1.15em;
		height: 1em;
		vertical-align: -0.12em;
		overflow: visible;
		fill: none;
		stroke: var(--mark, var(--pencil));
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		animation: beat 2s ease-in-out infinite;
	}

	@keyframes beat {
		0%,
		30%,
		100% {
			transform: scale(1);
		}
		15% {
			transform: scale(1.2);
		}
	}
</style>
