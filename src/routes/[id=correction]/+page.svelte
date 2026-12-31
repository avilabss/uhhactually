<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onDestroy } from 'svelte';
	import { art } from '#lib/art.ts';
	import Artwork from '#lib/components/Artwork.svelte';
	import Ask from '#lib/components/Ask.svelte';
	import Chat from '#lib/components/Chat.svelte';
	import Glasses from '#lib/components/Glasses.svelte';
	import Joke from '#lib/components/Joke.svelte';
	import Problem from '#lib/components/Problem.svelte';
	import Room from '#lib/components/Room.svelte';
	import Story from '#lib/components/Story.svelte';
	import { isRare, RARE_ODDS, wallOf } from '#lib/experts.ts';
	import { formatNerds } from '#lib/nerds.ts';
	import { seenNerds } from '#lib/seen-nerds.ts';
	import { reportCard } from '#lib/report-card.ts';
	import { SITE } from '#lib/site.ts';
	import { turn } from '#lib/turn.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let copied = $state(false);
	/** What was tapped here, shown before the server has answered. */
	let tapped = $state<boolean>();
	/** What the server last said yes to, since `data` was loaded. */
	let saved = $state<boolean>();
	let taps = 0;
	let cheers = $state(0);
	let left = false;
	onDestroy(() => (left = true));

	const nerdy = $derived(tapped ?? saved ?? data.nerds.mine);
	const total = $derived(data.nerds.total + Number(nerdy) - Number(data.nerds.mine));
	$effect(() => void seenNerds.set(data.id, total));
	const url = $derived(`${page.url.origin}/${data.id}`);
	// In UTC, so the server and the browser write the same.
	const until = $derived(
		data.until?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
	);
	const sending = $derived(copied ? 'Link copied' : 'Send the link');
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
	<!-- The picture's address below stays the one this was opened at, so that a preview deployment, with a
	     database of its own, shows its own. -->
	<link rel="canonical" href="{SITE}/{data.id}" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content="“{data.claim}”" />
	<meta property="og:url" content="{SITE}/{data.id}" />
	<meta property="og:image" content="{url}/card.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	{#if !data.published || data.takenDown}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<Room wall={wallOf(data.expert)}>
	<form
		class="piece"
		method="POST"
		action="?/nerd"
		{@attach enhance(async () => {
			const tap = ++taps;
			const on = !nerdy;
			tapped = on;
			if (on) cheers++;
			// `data` is another correction's when they go to one meanwhile.
			const { id, nerds } = data;
			const done = await turn();
			return async ({ result }) => {
				done();
				if (result.type === 'success') saved = on;
				// Only the last tap has the final say.
				if (tap !== taps) return;
				tapped = undefined;
				if (left) {
					// The list they went back to shows what they tapped, even if it didn't count.
					seenNerds.set(id, nerds.total + Number(saved ?? nerds.mine) - Number(nerds.mine));
					return;
				}
				// Not `update`, which also loads the page again: that gets in the way of someone who is
				// already going back, and leaves them where they were.
				await applyAction(result);
			};
		})}
	>
		<!-- Many get here from a link in a chat, without having seen the home page. -->
		{#if !data.mine && !data.takenDown}
			<p class="said">Someone said this. An expert couldn’t let it go.</p>
		{/if}
		{#if data.chat}
			<div class="chat"><Chat lines={data.chat} /></div>
		{:else}
			<p class="bubble claim">{data.claim}</p>
		{/if}
		<!-- The glasses are on the painting, so that's where people will tap. The button below does
		     the same for the keyboard and for screen readers. -->
		<button
			class="art"
			name="on"
			value={String(!nerdy)}
			tabindex="-1"
			aria-label="Push up the glasses on the painting"
			disabled={data.takenDown}
		>
			<Artwork id={data.art} glasses={nerdy ? 'up' : 'slipped'} travels />
		</button>
		<div class="label">
			<Joke text={data.correction} />
			{#if isRare(data.expert)}
				<p class="rare">Rare expert: 1 correction in {RARE_ODDS} gets one.</p>
			{/if}
			<p>
				<strong>{data.expert}</strong><br />
				<a href={art[data.art].source} rel="external">{art[data.art].credit}</a>
			</p>
			<table>
				<tbody>
					{#each reportCard(data.id) as [subject, mark] (subject)}
						<tr><th scope="row">{subject}</th><td>{mark}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if !data.takenDown}
			<div class="wide">
				<Story told={data} />
				<div class="nerds">
					<button class="button split" name="on" value={String(!nerdy)} aria-pressed={nerdy}>
						{nerdy ? 'Glasses are up' : 'Push up glasses'}
						<small><Glasses />{total ? formatNerds(total) : 'Be the first'}</small>
					</button>
					{#key cheers}
						{#if cheers}
							<span class="cheer" aria-hidden="true">
								{#each { length: 7 }, index (index)}<i style:--index={index}>
										<Glasses />
									</i>{/each}
							</span>
						{/if}
					{/key}
				</div>
				{#if !data.mine}
					<button type="button" class="button quiet send" onclick={send}>{sending}</button>
				{/if}
			</div>
		{/if}
	</form>

	{#if form?.problem}<Problem problem={form.problem} />{/if}

	<section>
		{#if data.takenDown}
			<h2>People reported this one, so it was taken down.</h2>
			<p>Only you can still open it, to delete it.</p>
		{:else if data.mine}
			<h2>Now make them see it.</h2>
			<button class="button" onclick={send}>{sending}</button>
			<form class="publish" method="POST" action="?/publish" {@attach enhance()}>
				<button class="button quiet" name="on" value={String(!data.published)}>
					{data.published ? 'Take it off the home page' : 'Put it on the home page'}
				</button>
				<p>
					{data.published
						? 'Everyone can see this one now.'
						: `Right now, only people with the link can see it, until ${until}.`}
				</p>
			</form>
			<a class="button" href={resolve('/')}>Correct someone else</a>
		{:else}
			<h2>You’ve been corrected.<br />Make it someone else’s problem.</h2>
			<Ask heading="h3" />
		{/if}

		<div class="small">
			{#if !data.mine && until}<p>This link works until {until}.</p>{/if}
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

	.chat {
		display: grid;
		/* As wide as a phone, or an answer ends up far from its question. */
		max-width: 28rem;
		gap: 0.4rem;
	}

	/* Belongs to what's below it. */
	.said {
		margin-bottom: -0.6rem;
	}

	.claim {
		transform-origin: 0 100%;
		animation: pop 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
	}

	.art {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		text-align: inherit;
		transform-origin: 50% -3rem;
		animation: swing 1.4s 0.1s ease-out;
	}

	.label {
		padding: 1.15rem;
		background: #fff;
		box-shadow: 0 5px 0 -1px rgb(0 0 0 / 0.3);
		color: var(--ink);
	}

	.label p {
		margin: 0.9rem 0;
	}

	/* The gilding catches the light. */
	.label .rare {
		padding: 0.3rem 0.7rem;
		border-radius: 6px;
		background: linear-gradient(100deg, var(--mark) 35%, #fff3cc 50%, var(--mark) 65%) 100% 0 / 300%;
		font-weight: 800;
		animation: glint 3.5s 2s infinite;
	}

	@keyframes glint {
		40%,
		100% {
			background-position: 0 0;
		}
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

	/* The video goes below both. */
	.wide {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.8rem;
	}

	.nerds {
		position: relative;
		grid-area: 1 / 2;
	}

	.send {
		grid-column: 1 / -1;
	}

	/* Once the joke has landed, a nudge to show that this can be pressed. */
	.nerds [aria-pressed='false'] {
		animation: nudge 0.6s 4s;
	}

	@keyframes nudge {
		25% {
			transform: translateY(-6px) rotate(-1.2deg);
		}
		55% {
			transform: translateY(2px) rotate(0.8deg);
		}
	}

	.nerds small :global(svg) {
		transform: translateY(5px) rotate(8deg);
		transition: transform 0.35s cubic-bezier(0.3, 1.9, 0.5, 1);
	}

	.nerds [aria-pressed='true'] :global(svg) {
		transform: translateY(-3px);
	}

	.cheer {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.cheer i {
		/* Seven glasses, so the fourth (3) is in the middle. They fan out from the button in an arc
		   about as wide as a phone, the middle ones first and highest; sizes set by eye. */
		--side: calc(var(--index) - 3);
		--away: max(var(--side), -1 * var(--side));
		position: absolute;
		left: calc(50% - 22px);
		top: 0.8rem;
		color: var(--mark);
		filter: drop-shadow(0 0 1px #14060c) drop-shadow(0 0 1px #14060c);
		animation: cheer 1.1s calc(var(--away) * 30ms) cubic-bezier(0.15, 0.7, 0.4, 1) both;
	}

	@keyframes cheer {
		from {
			opacity: 1;
			transform: scale(0.5);
		}
		60% {
			opacity: 1;
		}
		to {
			opacity: 0;
			transform: translate(
					calc(var(--side) * 3rem),
					calc(var(--side) * var(--side) * 0.7rem - 12rem)
				)
				rotate(calc(var(--side) * 22deg));
		}
	}

	section {
		margin-top: 2.2rem;
	}

	section h2 {
		margin-bottom: 0.9rem;
	}

	.publish {
		display: grid;
		gap: 0.4rem;
		margin: 0.8rem 0 1.1rem;
	}

	.small {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0 1rem;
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

		.said,
		.claim,
		.chat,
		.wide {
			grid-column: 1 / -1;
		}
	}
</style>
