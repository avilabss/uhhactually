<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Artwork from '#lib/components/Artwork.svelte';
	import Room from '#lib/components/Room.svelte';
</script>

<svelte:head><title>{page.status}, uhhactually</title></svelte:head>

<Room>
	<div>
		<Artwork id="silence" />
		<h1>
			{page.status === 404
				? 'Nothing here. Someone was probably right about something.'
				: 'Uhh, actually, that broke.'}
		</h1>
		<a class="button" href={resolve('/')}>Correct someone</a>
	</div>
</Room>

<style>
	div {
		display: grid;
		gap: 1.5rem;
		max-width: 22rem;
	}

	.button {
		background: var(--pencil);
		color: #fff;
	}
</style>
