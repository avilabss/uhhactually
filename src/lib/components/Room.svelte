<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import Wordmark from './Wordmark.svelte';

	type Props = {
		/** The wall's colour, dark enough for white text. */
		wall: string;
		children: Snippet;
		/** What's in the darker room below. */
		lobby?: Snippet;
	};
	let { wall, children, lobby }: Props = $props();

	// iPhones show the page's own background behind the status bar and the address bar.
	$effect(() => {
		document.documentElement.style.background = wall;
	});
</script>

<svelte:head>
	<meta name="theme-color" content={wall} />
</svelte:head>

<div class="building" style:--wall={wall}>
	<div class="room">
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
		<div>
			<a href={resolve('/about')}>Fine print</a>
			<a href="https://github.com/avilabss/uhhactually" target="_blank" rel="noopener">
				Source code
			</a>
		</div>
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
		--on: #fff;
		--mark: #ffc53d;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: 1.4rem max(1.25rem, 50vw - 26rem) 1.6rem;
		background: var(--wall);
		color: var(--on);
		/* On a phone, a frame's corner swings past the edge, which would widen the page. */
		overflow-x: clip;
		transition: background-color 0.5s;
	}

	.room:last-child {
		flex: 1;
	}

	/* Lights down, so the colours of the entries come out. */
	.lobby {
		padding-top: 2rem;
		background: color-mix(in srgb, var(--wall), #000 68%);
	}

	main {
		min-width: 0;
	}

	footer {
		display: flex;
		justify-content: space-between;
		align-items: start;
		margin-top: auto;
		padding-top: 0.8rem;
		border-top: 1px solid rgb(255 255 255 / 0.25);
		font-size: 1rem;
	}

	footer div {
		display: grid;
		justify-items: start;
	}

	footer a {
		/* Tall enough for a thumb. */
		line-height: 2.4rem;
		text-decoration: none;
	}

	.credit {
		font-weight: 700;
	}

	footer a:hover {
		text-decoration: underline;
	}

	svg {
		width: 1.15em;
		height: 1em;
		vertical-align: -0.12em;
		overflow: visible;
		fill: none;
		stroke: var(--mark);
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
