<script lang="ts">
	import { resolve } from '$app/paths';

	let { problem, favourite }: { problem: string; favourite?: string } = $props();
</script>

<p role="alert">
	{problem}
	{#if favourite}
		<a href={resolve('/[id=correction]', { id: favourite })}>Here’s one they made earlier.</a>
	{/if}
</p>

<style>
	p {
		margin: 0.8rem 0;
		padding: 0.7rem 0.9rem;
		border-radius: 6px;
		background: #fff;
		color: var(--ink);
		font-weight: 700;
	}
</style>
