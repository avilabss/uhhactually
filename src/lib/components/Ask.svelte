<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { onDestroy, untrack } from 'svelte';
	import { CLAIM_MAX, type Level, levels } from '#lib/levels.ts';
	import { shrink } from '#lib/screenshot.ts';
	import { turn } from '#lib/turn.ts';
	import { people, type Who } from '#lib/who.ts';
	import Choice from './Choice.svelte';
	import Consulting from './Consulting.svelte';
	import Problem from './Problem.svelte';

	type Props = {
		level?: Level;
		/** On the home page the question is the title of the page. */
		heading: 'h1' | 'h3';
		/** What came back from the last try, when that wasn't a correction. */
		result?: { problem?: string; favourite?: string; claim?: string; who?: Who } | null;
	};
	let { level = $bindable('smug'), heading, result }: Props = $props();

	const examples = [
		'We should totally hang out soon',
		'I’m five minutes away',
		'It works on my machine',
		'I only had one slice',
		'I’m not even competitive'
	];
	let placeholder = $state(examples[0]);
	let who = $state<Who>(untrack(() => result?.who) ?? 'someone');
	let box = $state<HTMLTextAreaElement>();
	let asking = $state<{ claim?: string; picture?: string }>();
	let left = false;
	onDestroy(() => {
		left = true;
		removePicture();
	});

	/** A chat instead of a claim; `url` shows it here. */
	let picture = $state<{ file: Blob; url: string }>();
	let trouble = $state<string>();
	/** Shrinking it takes our script, so without that there's no button for it. */
	let ready = $state(false);
	$effect(() => void (ready = true));

	let picks = 0;
	function removePicture() {
		picks++;
		if (picture) URL.revokeObjectURL(picture.url);
		picture = undefined;
	}

	async function addPicture(files?: FileList | null) {
		const file = [...(files ?? [])].find(({ type }) => type.startsWith('image/'));
		if (!file || asking) return;
		trouble = undefined;
		// Right away, so that nobody sends the one they're replacing.
		removePicture();
		const pick = picks;
		try {
			const small = await shrink(file);
			// They picked another one meanwhile, or sent what they typed.
			if (left || asking || pick !== picks) return;
			picture = { file: small, url: URL.createObjectURL(small) };
		} catch (cause) {
			console.error(cause);
			if (pick === picks) trouble = 'That picture won’t open. Try a screenshot.';
		}
	}

	// Types one example after the other until there's something better in the box. In milliseconds:
	// a letter takes about as long as on a phone, erasing is quicker, and a full line stays long
	// enough to read twice.
	$effect(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let example = 0;
		let shown = examples[0].length;
		let step = -1;
		let timer = setTimeout(type, 2500);
		function type() {
			shown += step;
			// A space keeps the box from falling back to another placeholder height.
			placeholder = examples[example].slice(0, shown) || ' ';
			let wait = step < 0 ? 22 : 55;
			if (shown === 0) {
				step = 1;
				example = (example + 1) % examples.length;
				wait = 350;
			} else if (shown === examples[example].length) {
				step = -1;
				wait = 2500;
			}
			if (!box?.value) timer = setTimeout(type, wait);
		}
		return () => clearTimeout(timer);
	});
</script>

<svelte:window
	onpaste={(event) => {
		// Copied text can come with a picture of itself, from Excel for one.
		if (event.clipboardData?.types.includes('text/plain')) return;
		void addPicture(event.clipboardData?.files);
	}}
/>

<!-- Always asks the home page, so from a correction's page that's also where a problem or a kind
     answer shows, with what they typed. -->
<form
	method="POST"
	action={resolve('/')}
	enctype="multipart/form-data"
	ondragover={(event) => event.dataTransfer?.types.includes('Files') && event.preventDefault()}
	ondrop={(event) => {
		if (!event.dataTransfer?.files.length) return;
		event.preventDefault();
		void addPicture(event.dataTransfer.files);
	}}
	{@attach enhance(async ({ formData, cancel }) => {
		if (picture) formData.set('screenshot', picture.file);
		asking = picture ? { picture: picture.url } : { claim: String(formData.get('claim')) };
		trouble = undefined;
		// Puts a phone's keyboard away, which would cover half of the show.
		box?.blur();
		const done = await turn();
		if (left) {
			// Unsent yet, and they'd never see the link to it.
			cancel();
			done();
			return;
		}
		return async ({ update }) => {
			done();
			// They went somewhere else meanwhile; don't pull them back.
			if (left) return;
			await update({ reset: false });
			asking = undefined;
		};
	})}
>
	<svelte:element this={heading} class="question">
		What did
		<Choice name="who" label="Who said it?" options={people} bind:value={who} />
		say this time?
	</svelte:element>
	{#if picture}
		<div class="picture">
			<img src={picture.url} alt="Your screenshot" />
			<div>
				<p>We’ll find the line that deserves it.</p>
				<button type="button" class="link" onclick={removePicture}>Type it instead</button>
			</div>
		</div>
	{:else}
		<div class="box">
			<textarea
				bind:this={box}
				name="claim"
				aria-label="What they said"
				{placeholder}
				maxlength={CLAIM_MAX}
				required
				rows="2"
				defaultValue={result?.claim ?? ''}
				onkeydown={(event) => {
					// Enter sends, as in the chats these come from; a claim has no second line.
					if (event.key !== 'Enter' || event.isComposing) return;
					event.preventDefault();
					if (!asking) event.currentTarget.form?.requestSubmit();
				}}></textarea>
			{#if ready}
				<label class="add">
					<!-- A picture of two messages. -->
					<svg viewBox="0 0 26 22" aria-hidden="true">
						<path d="M2 9V5q0-3 3-3h9q3 0 3 3v1q0 3-3 3z" />
						<path d="M24 20v-4q0-3-3-3h-8q-3 0-3 3v1q0 3 3 3z" />
					</svg>
					Add the chat
					<input
						type="file"
						accept="image/*"
						aria-label="Add a screenshot of the chat"
						onchange={(event) => {
							void addPicture(event.currentTarget.files);
							// So that picking the same one again counts as a change.
							event.currentTarget.value = '';
						}}
					/>
				</label>
			{/if}
		</div>
	{/if}
	<fieldset>
		<legend>How mean?</legend>
		{#each Object.entries(levels) as [name, { label }] (name)}
			<label><input type="radio" name="level" value={name} bind:group={level} />{label}</label>
		{/each}
	</fieldset>
	{#if trouble}<Problem problem={trouble} />{/if}
	{#if result?.problem && !asking && !trouble}
		<Problem problem={result.problem} favourite={result.favourite} />
	{/if}
	<button class="button" disabled={asking !== undefined}>Uhh, actually…</button>
</form>

{#if asking}<Consulting {...asking} />{/if}

<style>
	.question {
		margin-bottom: 1rem;
	}

	h3.question {
		margin-top: 0;
		font: 900 1.6rem/1.1 var(--serif);
	}

	.box {
		position: relative;
	}

	/* Below what's typed, so it never covers that. */
	.add {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 40px;
		padding: 0 0.8rem;
		border-radius: 10px;
		background: color-mix(in srgb, var(--ink), #fff 90%);
		color: var(--ink);
		font-size: 1.05rem;
		font-weight: 800;
		cursor: pointer;
	}

	.add:hover {
		background: color-mix(in srgb, var(--ink), #fff 84%);
	}

	.add:has(:focus-visible) {
		outline: 3px solid var(--on);
		outline-offset: 2px;
	}

	.add input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
		/* Hides the browser's own words, which would make it wider than the button. */
		font-size: 0;
	}

	.add svg {
		width: 22px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.picture {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.7rem;
		border-radius: 18px 18px 18px 4px;
		background: #fff;
		color: var(--ink);
	}

	.picture img {
		width: 5rem;
		height: 7rem;
		border-radius: 10px;
		object-fit: cover;
		/* The end of the chat, where it's happening. */
		object-position: bottom;
	}

	.picture p {
		font-size: 1.2rem;
		font-weight: 700;
		line-height: 1.25;
	}

	.picture .link {
		font-weight: 700;
	}

	textarea {
		display: block;
		width: 100%;
		padding: 0.8rem 0.9rem 3.4rem;
		border: 0;
		border-radius: 18px 18px 18px 4px;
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
		gap: 4px;
		margin: 0.9rem 0;
		padding: 4px;
		border: 0;
		border-radius: 12px;
		background: rgb(0 0 0 / 0.28);
	}

	legend {
		position: absolute;
		clip-path: inset(50%);
	}

	fieldset label {
		position: relative;
		flex: 1;
		display: grid;
		place-items: center;
		min-height: 46px;
		border-radius: 9px;
		font-weight: 800;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}

	fieldset label:has(:checked) {
		background: #fff;
		color: var(--wall);
	}

	fieldset label:has(:focus-visible) {
		outline: 3px solid var(--on);
		outline-offset: 2px;
	}

	fieldset label input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>
