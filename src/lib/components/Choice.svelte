<script lang="ts" generics="Name extends string">
	/**
	 * A choice in the middle of a sentence, in the sentence's own letters. Radio buttons in a popover:
	 * the browser opens and closes it, also before our script is there, and knows the keys.
	 */
	type Props = {
		name: string;
		label: string;
		options: Record<Name, string>;
		value: Name;
	};
	let { name, label, options, value = $bindable() }: Props = $props();

	const id = $props.id();

	function closesByItself(panel: HTMLElement) {
		const click = ({ target }: MouseEvent) => {
			// The arrow keys "click" too, on the radio button itself, while someone is still looking.
			if (target instanceof HTMLInputElement) return;
			if ((target as HTMLElement).closest('label')) panel.hidePopover?.();
		};
		const key = (event: KeyboardEvent) => {
			if (event.key !== 'Enter') return;
			// It would send the form.
			event.preventDefault();
			panel.hidePopover?.();
		};
		const toggle = ({ newState }: ToggleEvent) =>
			newState === 'open' && panel.querySelector<HTMLInputElement>(':checked')?.focus();
		panel.addEventListener('click', click);
		panel.addEventListener('keydown', key);
		panel.addEventListener('toggle', toggle);
		return () => {
			panel.removeEventListener('click', click);
			panel.removeEventListener('keydown', key);
			panel.removeEventListener('toggle', toggle);
		};
	}
</script>

<!-- Spans, because it stands in a heading. -->
<span>
	<button type="button" popovertarget={id} aria-haspopup="dialog" title={label}>
		{options[value]}
	</button>
	<span
		class="options"
		{id}
		popover="auto"
		role="radiogroup"
		aria-label={label}
		{@attach closesByItself}
	>
		<span class="title" aria-hidden="true">{label}</span>
		{#each Object.entries<string>(options) as [option, text] (option)}
			<label><input type="radio" {name} value={option} bind:group={value} />{text}</label>
		{/each}
	</span>
</span>

<style>
	button {
		padding: 0;
		border: 0;
		border-bottom: 0.09em solid var(--mark);
		background: none;
		color: var(--mark);
		font: inherit;
		letter-spacing: inherit;
		white-space: nowrap;
	}

	/* The arrow of a list that opens. */
	button::after {
		content: '';
		display: inline-block;
		width: 0.32em;
		height: 0.32em;
		margin: 0 0.12em 0.16em 0.24em;
		border: solid;
		border-width: 0 0.09em 0.09em 0;
		rotate: 45deg;
	}

	/* On a phone, a sheet within reach of the thumb. */
	.options {
		inset: auto 0 0;
		width: 100%;
		max-width: none;
		max-height: 85dvh;
		margin: 0;
		padding: 1.1rem 1.1rem calc(1.1rem + env(safe-area-inset-bottom));
		border: 0;
		border-radius: 22px 22px 0 0;
		background: #fff;
		box-shadow: 0 10px 40px rgb(0 0 0 / 0.5);
		color: var(--ink);
		font: 800 1.2rem/1.2 var(--sans);
		letter-spacing: 0;
	}

	.options:popover-open {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
		animation: rise 0.25s cubic-bezier(0.2, 0.9, 0.3, 1);
	}

	.options::backdrop {
		background: rgb(10 5 15 / 0.55);
	}

	@keyframes rise {
		from {
			transform: translateY(100%);
		}
	}

	.title {
		grid-column: 1 / -1;
		margin-bottom: 0.3rem;
		font: 900 1.5rem/1.1 var(--serif);
	}

	label {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 50px;
		padding: 0.4rem 0.9rem;
		border-radius: 10px;
		background: color-mix(in srgb, var(--ink), #fff 92%);
		cursor: pointer;
	}

	label:hover {
		background: color-mix(in srgb, var(--ink), #fff 85%);
	}

	label:has(:checked) {
		background: var(--mark);
	}

	label:has(:focus-visible) {
		outline: 3px solid var(--ink);
		outline-offset: -3px;
	}

	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	/* With room, a menu below the words. */
	@media (min-width: 44rem) {
		.options {
			inset: 0;
			width: 22rem;
			height: fit-content;
			margin: auto;
			border-radius: 16px;
		}

		.options::backdrop {
			background: none;
		}

		@keyframes rise {
			from {
				opacity: 0;
				transform: translateY(-8px);
			}
		}

		/* Until a browser can do this, it's in the middle of the window. */
		@supports (position-area: bottom span-right) {
			.options {
				inset: auto;
				margin: 0.6rem 0;
				position-area: bottom span-right;
				position-try-fallbacks: flip-block;
			}
		}
	}

	/* Safari before 17 has no popovers: all options are simply there, below the sentence. */
	@supports not selector(:popover-open) {
		button::after {
			content: none;
		}

		.options {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem;
			margin-top: 0.6rem;
			padding: 0;
			background: none;
			box-shadow: none;
			font-size: 1rem;
		}

		.title {
			display: none;
		}

		label {
			min-height: 40px;
		}
	}
</style>
