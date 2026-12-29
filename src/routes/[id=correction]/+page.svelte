<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { art } from '#lib/art.ts';
	import Artwork from '#lib/components/Artwork.svelte';
	import Glasses from '#lib/components/Glasses.svelte';
	import Problem from '#lib/components/Problem.svelte';
	import Room from '#lib/components/Room.svelte';
	import { experts } from '#lib/experts.ts';
	import { formatNerds } from '#lib/nerds.ts';
	import { reportCard } from '#lib/report-card.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let replying = $state(false);
	let copied = $state(false);

	const url = $derived(`${page.url.origin}/${data.id}`);
	const title = $derived(`You’ve been corrected by ${data.expert}`);

	async function send() {
		if (navigator.share) {
			// Rejects when the person closes the share sheet, which is their right.
			await navigator.share({ title, url }).catch(() => {});
			return;
		}
		await navigator.clipboard.writeText(url);
		copied = true;
	}
</script>

<svelte:head>
	<title>“{data.claim}” Uhh, actually…</title>
	<meta property="og:title" content={title} />
	<meta property="og:description" content="“{data.claim}”" />
	<meta property="og:url" content={url} />
	<meta property="og:image" content="{url}/card.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	{#if !data.published || data.takenDown}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<Room wall={experts[data.expert].wall}>
	<div class="piece">
		<div class="claim">
			<p class="bubble">{data.claim}</p>
			{#if data.parentId}<a href={resolve('/[id=correction]', { id: data.parentId })}>
					Which was itself a correction
				</a>{/if}
		</div>
		<Artwork id={data.art} />
		<div class="label">
			<h1>{data.correction}</h1>
			<p><strong>{data.expert}</strong><br />{art[data.art].credit}</p>
			<table>
				<tbody>
					{#each reportCard(data.id) as [subject, mark] (subject)}
						<tr><th scope="row">{subject}</th><td>{mark}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if !data.takenDown}
			<form class="wide" method="POST" action="?/nerd" {@attach enhance()}>
				<button
					class="nerd"
					name="on"
					value={String(!data.nerds.mine)}
					aria-pressed={data.nerds.mine}
				>
					<Glasses />
					<span>{data.nerds.mine ? 'Glasses pushed up' : 'Push up glasses'}</span>
					<span class="count">{formatNerds(data.nerds.total)}</span>
				</button>
			</form>
		{/if}
	</div>

	{#if form?.problem}
		<Problem {...form} />
	{/if}
	{#if form?.aside}<p class="aside" role="status">{form.aside}</p>{/if}

	<section>
		{#if data.takenDown}
			<h2>People reported this one, so it was taken down.</h2>
			<p>Only you can still open it, to delete it.</p>
		{:else if data.mine}
			<h2>Now make them see it.</h2>
			<button class="button" onclick={send}>{copied ? 'Link copied' : 'Send the link'}</button>
			{#if !data.isReply}
				<form class="publish" method="POST" action="?/publish" {@attach enhance()}>
					<button class="button quiet" name="on" value={String(!data.published)}>
						{data.published ? 'Take it off the home page' : 'Put it on the home page'}
					</button>
					<p>
						{data.published
							? 'Everyone can see this one now.'
							: 'Right now, only people with the link can see it.'}
					</p>
				</form>
			{/if}
		{:else}
			<h2>You’ve been corrected.<br />Make it someone else’s problem.</h2>
			<a class="button" href={resolve('/')}>Correct someone</a>
		{/if}

		<div class="small">
			{#if !data.takenDown}
				<form
					method="POST"
					action="?/reply"
					{@attach enhance(() => {
						replying = true;
						return async ({ update }) => {
							await update();
							replying = false;
						};
					})}
				>
					<button class="link" disabled={replying}>
						{replying ? 'Consulting a second expert…' : 'Uhh, actually, correct this correction'}
					</button>
				</form>
			{/if}
			{#if data.mine}
				<form method="POST" action="?/remove" {@attach enhance()}>
					<button class="link">Delete it</button>
				</form>
			{:else if form?.reported}
				<p role="status">Reported. A few of those and it comes down.</p>
			{:else if data.reportable}
				<form method="POST" action="?/report" {@attach enhance()}>
					<button class="link">Report it</button>
				</form>
			{/if}
		</div>
	</section>
</Room>

<style>
	.piece {
		display: grid;
		gap: 1.2rem;
	}

	.claim a {
		display: inline-block;
		margin-top: 0.5rem;
		font-weight: 700;
	}

	.bubble {
		width: fit-content;
		max-width: 92%;
		padding: 0.7rem 1rem;
		border-radius: 18px 18px 18px 4px;
		background: #fff;
		color: var(--ink);
		font-size: 1.3rem;
		overflow-wrap: anywhere;
	}

	.label,
	.aside {
		padding: 1.15rem;
		background: #fff;
		color: var(--ink);
	}

	.label {
		box-shadow: 0 5px 0 -1px rgb(0 0 0 / 0.3);
	}

	.aside {
		margin-top: 1.2rem;
		font-size: 1.35rem;
	}

	h1 {
		font-size: 1.85rem;
		line-height: 1.12;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}

	.label p {
		margin: 0.9rem 0;
	}

	strong {
		font-weight: 800;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.2rem 0;
		font-weight: 500;
		text-align: left;
	}

	td {
		font-weight: 800;
		font-variant-numeric: lining-nums tabular-nums;
		text-align: right;
	}

	.nerd {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		min-height: 54px;
		padding: 0.5rem 1rem;
		border: 2px solid #fff;
		border-radius: 6px;
		background: none;
		font-weight: 700;
	}

	.nerd :global(svg) {
		transition: transform 0.25s cubic-bezier(0.3, 1.8, 0.5, 1);
	}

	.nerd[aria-pressed='true'] {
		background: #fff;
		color: var(--wall);
	}

	.nerd[aria-pressed='true'] :global(svg) {
		transform: translateY(-6px) rotate(-3deg);
	}

	.count {
		margin-left: auto;
		font-variant-numeric: lining-nums tabular-nums;
	}

	section {
		margin-top: 2rem;
	}

	section h2 {
		margin-bottom: 0.9rem;
	}

	.button {
		background: #fff;
		color: var(--wall);
	}

	.quiet {
		border-color: #fff;
		background: none;
		color: #fff;
	}

	.publish {
		display: grid;
		gap: 0.4rem;
		margin-top: 0.75rem;
	}

	.small {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 1.5rem;
		margin-top: 0.9rem;
	}

	/* On a phone, five lines of joke have to fit on the screen without scrolling. */
	@media (width < 44rem) {
		.piece {
			--art-ratio: 5 / 4;
		}
	}

	@media (min-width: 44rem) {
		.piece {
			grid-template-columns: 18rem 1fr;
			gap: 1.4rem 2.2rem;
			align-items: start;
		}

		.claim,
		.wide {
			grid-column: 1 / -1;
		}

		h1 {
			font-size: 2.1rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.nerd :global(svg) {
			transition: none;
		}
	}
</style>
