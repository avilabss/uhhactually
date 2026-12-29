<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Artwork from '#lib/components/Artwork.svelte';
	import Problem from '#lib/components/Problem.svelte';
	import Room from '#lib/components/Room.svelte';
	import { CLAIM_MAX, levels } from '#lib/levels.ts';
	import { formatNerds } from '#lib/nerds.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let asking = $state(false);
	const description =
		'Paste something a friend said. An expert will correct it: technically true, completely beside the point.';
</script>

<svelte:head>
	<title>uhhactually: say something, we’ll correct it</title>
	<meta name="description" content={description} />
	<meta property="og:title" content="Say something. We’ll correct it." />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={page.url.origin} />
	<meta property="og:image" content="{page.url.origin}/card.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<Room>
	<div class="hero">
		<div class="art"><Artwork id="mocking" /></div>
		<div>
			{#if form?.aside}
				<p class="aside" role="status">{form.aside}</p>
			{:else}
				<h1>Say something. We’ll correct it.</h1>
			{/if}
			<form
				method="POST"
				{@attach enhance(() => {
					asking = true;
					return async ({ update }) => {
						await update({ reset: false });
						asking = false;
					};
				})}
			>
				<textarea
					name="claim"
					aria-label="Something someone said"
					placeholder="We should totally hang out soon"
					maxlength={CLAIM_MAX}
					required
					rows="3"
					onkeydown={(event) => {
						// Enter sends, as in the chats these come from; a claim has no second line.
						if (event.key !== 'Enter' || event.isComposing) return;
						event.preventDefault();
						if (!asking) event.currentTarget.form?.requestSubmit();
					}}></textarea>
				<fieldset>
					<legend>How mean?</legend>
					{#each Object.entries(levels) as [level, label] (level)}
						<label>
							<!-- Not `checked`: that would undo a choice made while the page was still loading. -->
							<input
								type="radio"
								name="level"
								value={level}
								defaultChecked={level === 'smug'}
							/>{label}
						</label>
					{/each}
				</fieldset>
				{#if form?.problem && !asking}
					<Problem {...form} />
				{/if}
				<button class="button" disabled={asking}>
					{asking ? 'Consulting an expert…' : 'Correct me'}
				</button>
			</form>
		</div>
	</div>

	{#if data.wall.length}
		<section>
			<h2>Most insufferable today</h2>
			<ol>
				{#each data.wall as entry (entry.id)}
					<li>
						<Artwork id={entry.art} thumb />
						<div>
							<a href={resolve('/[id=correction]', { id: entry.id })}>“{entry.claim}”</a>
							<p>{entry.correction}</p>
							<strong>{formatNerds(entry.nerds)}</strong>
						</div>
					</li>
				{/each}
			</ol>
			<p>One like is one millinerd. Uhh, actually, that should be one nerd.</p>
		</section>
	{/if}
</Room>

<style>
	.hero {
		display: grid;
		gap: 1.4rem;
	}

	.art {
		width: min(62%, 15rem);
		margin: 0 auto;
	}

	h1 {
		margin-bottom: 1rem;
		font-size: 2.75rem;
	}

	.aside {
		margin-bottom: 1.2rem;
		padding: 1.15rem;
		background: #fff;
		font-size: 1.35rem;
	}

	textarea {
		display: block;
		width: 100%;
		padding: 0.8rem 0.9rem;
		border: 0;
		border-radius: 6px;
		background: #fff;
		color: var(--ink);
		font: 500 1.35rem/1.3 var(--sans);
		resize: none;
	}

	textarea::placeholder {
		color: #86646f;
	}

	fieldset {
		display: flex;
		gap: 0.4rem;
		margin: 0.75rem 0;
		padding: 0;
		border: 0;
	}

	legend {
		position: absolute;
		clip-path: inset(50%);
	}

	label {
		position: relative;
		flex: 1;
		display: grid;
		place-items: center;
		min-height: 46px;
		border: 2px solid var(--on);
		border-radius: 6px;
		font-weight: 700;
		cursor: pointer;
	}

	label:has(:checked) {
		background: var(--on);
		color: var(--pink);
	}

	label:has(:focus-visible) {
		outline: 3px solid var(--on);
		outline-offset: 3px;
	}

	label input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.button {
		background: var(--pencil);
		color: #fff;
	}

	section {
		margin-top: 2.6rem;
	}

	ol {
		margin: 0.6rem 0 1rem;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 4.5rem 1fr;
		gap: 1rem;
		align-items: start;
		padding: 0.9rem 0;
	}

	li a {
		font-weight: 800;
		text-decoration: none;
	}

	li a:hover {
		text-decoration: underline;
	}

	li p {
		margin: 0.1rem 0 0.25rem;
		overflow-wrap: anywhere;
	}

	strong {
		font-weight: 800;
		font-variant-numeric: lining-nums;
	}

	@media (min-width: 44rem) {
		.hero {
			grid-template-columns: 17rem 1fr;
			gap: 2.6rem;
			align-items: center;
		}

		.art {
			width: 100%;
		}

		h1 {
			font-size: 3.4rem;
		}
	}
</style>
