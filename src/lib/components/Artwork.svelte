<script lang="ts">
	import { art, artUrl, type ArtId, type Piece } from '#lib/art.ts';

	let { id, thumb = false }: { id: ArtId; thumb?: boolean } = $props();

	const piece: Piece = $derived(art[id]);
</script>

<span class={['frame', { thumb, clip: piece.clip }]}>
	{#if thumb}
		<!-- Next to the claim it belongs to, which says it all. -->
		<img src={artUrl(id, '-thumb')} alt="" width="160" height="200" loading="lazy" />
	{:else}
		<picture>
			{#if piece.clip}
				<source media="(prefers-reduced-motion: reduce)" srcset={artUrl(id, '-still')} />
			{/if}
			<img
				src={artUrl(id)}
				alt={piece.alt}
				width={piece.clip ? 480 : 640}
				height={piece.clip ? 480 : 800}
			/>
		</picture>
	{/if}
</span>

<style>
	.frame {
		--own-ratio: 4 / 5;
		display: block;
		padding: 13px;
		background: linear-gradient(135deg, #f6dc8c, #a9771d 28%, #efcd6b 50%, #8a5c14 74%, #e6bf58);
		box-shadow:
			inset 0 0 0 2px #7b500f,
			inset 0 0 0 8px rgb(255 236 170 / 0.35),
			0 16px 22px -10px rgb(20 5 12 / 0.6);
	}

	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: var(--art-ratio, var(--own-ratio));
		object-fit: cover;
		/* Faces are near the top of a portrait. */
		object-position: 50% 12%;
		box-shadow: 0 0 0 3px #4d300a;
	}

	.clip {
		--own-ratio: 1;
	}

	.thumb {
		padding: 5px;
		box-shadow:
			inset 0 0 0 1px #7b500f,
			0 6px 9px -4px rgb(20 5 12 / 0.6);
	}

	.thumb img {
		aspect-ratio: 4 / 5;
		box-shadow: 0 0 0 1px #4d300a;
	}
</style>
