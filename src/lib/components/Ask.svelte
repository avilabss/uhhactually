<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { onDestroy, untrack } from 'svelte';
	import { CLAIM_MAX, type Level, levels } from '#lib/levels.ts';
	import { turn } from '#lib/turn.ts';
	import { people, type Who } from '#lib/who.ts';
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
	let box: HTMLTextAreaElement;
	let asking = $state<string>();
	let left = false;
	onDestroy(() => (left = true));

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
			if (!box.value) timer = setTimeout(type, wait);
		}
		return () => clearTimeout(timer);
	});
</script>

<!-- Always asks the home page, so from a correction's page that's also where a problem or a kind
     answer shows, with what they typed. -->
<form
	method="POST"
	action={resolve('/')}
	{@attach enhance(async ({ formData, cancel }) => {
		asking = String(formData.get('claim'));
		// Puts a phone's keyboard away, which would cover half of the show.
		box.blur();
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
		<span class="who">
			<!-- As wide as what's chosen; a select is as wide as its longest option. -->
			<span aria-hidden="true">{people[who]}</span>
			<select name="who" aria-label="Who said it" bind:value={who}>
				{#each Object.entries(people) as [name, text] (name)}
					<option value={name}>{text}</option>
				{/each}
			</select>
		</span>
		say this time?
	</svelte:element>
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
	<fieldset>
		<legend>How mean?</legend>
		{#each Object.entries(levels) as [name, { label }] (name)}
			<label><input type="radio" name="level" value={name} bind:group={level} />{label}</label>
		{/each}
	</fieldset>
	{#if result?.problem && !asking}
		<Problem problem={result.problem} favourite={result.favourite} />
	{/if}
	<button class="button" disabled={asking !== undefined}>Uhh, actually…</button>
</form>

{#if asking !== undefined}<Consulting claim={asking} />{/if}

<style>
	.question {
		margin-bottom: 1rem;
	}

	h3.question {
		margin-top: 0;
		font: 900 1.6rem/1.1 var(--serif);
	}

	.who {
		position: relative;
		display: inline-block;
		border-bottom: 0.09em solid var(--mark);
		color: var(--mark);
		white-space: nowrap;
	}

	/* The arrow of a list that opens. */
	.who > span::after {
		content: '';
		display: inline-block;
		width: 0.32em;
		height: 0.32em;
		margin: 0 0.12em 0.16em 0.24em;
		border: solid;
		border-width: 0 0.09em 0.09em 0;
		rotate: 45deg;
	}

	.who:has(:focus-visible) {
		outline: 3px solid var(--on);
		outline-offset: 2px;
	}

	select {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		cursor: pointer;
		/* Below 16px iPhones zoom in on it. */
		font-size: 1rem;
	}

	option {
		color: var(--ink);
	}

	textarea {
		display: block;
		width: 100%;
		padding: 0.8rem 0.9rem;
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

	label {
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

	label:has(:checked) {
		background: #fff;
		color: var(--wall);
	}

	label:has(:focus-visible) {
		outline: 3px solid var(--on);
		outline-offset: 2px;
	}

	label input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>
