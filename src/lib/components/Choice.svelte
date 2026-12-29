<script lang="ts" generics="Name extends string">
	/** A choice in the middle of a sentence, in the sentence's own letters. */
	type Props = {
		name: string;
		label: string;
		options: Record<Name, string>;
		value: Name;
	};
	let { name, label, options, value = $bindable() }: Props = $props();
</script>

<span class="choice">
	<!-- As wide as what's chosen; a select is as wide as its longest option. -->
	<span aria-hidden="true">{options[value]}</span>
	<select {name} aria-label={label} bind:value>
		{#each Object.entries<string>(options) as [option, text] (option)}
			<option value={option}>{text}</option>
		{/each}
	</select>
</span>

<style>
	.choice {
		position: relative;
		display: inline-block;
		border-bottom: 0.09em solid var(--mark);
		color: var(--mark);
		white-space: nowrap;
	}

	/* The arrow of a list that opens. */
	.choice > span::after {
		content: '';
		display: inline-block;
		width: 0.32em;
		height: 0.32em;
		margin: 0 0.12em 0.16em 0.24em;
		border: solid;
		border-width: 0 0.09em 0.09em 0;
		rotate: 45deg;
	}

	.choice:has(:focus-visible) {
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
</style>
