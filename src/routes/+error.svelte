<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Artwork from '#lib/components/Artwork.svelte';
	import Room from '#lib/components/Room.svelte';
</script>

<svelte:head><title>{page.status}, uhhactually</title></svelte:head>

<Room wall="#a32a1c">
	<div>
		<Artwork id="silence" glasses="slipping" />
		<h1>
			{page.status === 404
				? 'Nothing here. Someone was probably right about something.'
				: 'Uhh, actually, that broke.'}
		</h1>
		{#if page.status === 404}
			<p>
				If it was a correction: its maker can take it back, and one that isn’t on the home page goes
				after 90 days.
			</p>
		{/if}
		<a class="button" href={resolve('/')}>Correct someone</a>
	</div>
</Room>

<style>
	div {
		display: grid;
		gap: 1.5rem;
		max-width: 22rem;
	}
</style>
