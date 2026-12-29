<script lang="ts">
	import { art, artUrl, type ArtId, type Piece } from '#lib/art.ts';
	import Specs from './Specs.svelte';

	type Props = {
		id: ArtId;
		thumb?: boolean;
		/** Whether the glasses sit on the eyes, have slid down the nose, or keep sliding. */
		glasses?: 'up' | 'slipped' | 'slipping';
		/** This frame flies to the next page's frame, or came from the last one's. */
		travels?: boolean;
	};
	let { id, thumb = false, glasses, travels = false }: Props = $props();

	/** Everyone else gets the still, and so do browsers that can't read AVIF at all. */
	const MOVES = '(prefers-reduced-motion: no-preference)';

	const piece: Piece = $derived(art[id]);
	const eyes = $derived(piece.eyes);
</script>

<span class={['frame', { thumb, clip: piece.clip, travels }]}>
	{#if thumb}
		<!-- Next to the claim it belongs to, which says it all. -->
		<picture>
			{#if piece.clip}
				<source media={MOVES} type="image/avif" srcset={artUrl(id, '-thumb.avif')} />
			{/if}
			<img src={artUrl(id, '-thumb.webp')} alt="" width="160" height="200" loading="lazy" />
		</picture>
	{:else}
		<span class="canvas">
			<!-- The small one shows until the real one is there. -->
			<picture style:background-image="url({artUrl(id, '-thumb.webp')})">
				{#if piece.clip}
					<source media={MOVES} type="image/avif" srcset={artUrl(id, '.avif')} />
				{/if}
				<img
					src={artUrl(id, piece.clip ? '-still.webp' : '.webp')}
					alt={piece.alt}
					width={piece.clip ? 480 : 640}
					height={piece.clip ? 480 : 800}
				/>
				{#if glasses && eyes}
					<span
						class={['glasses', glasses]}
						style:left="{eyes.x}%"
						style:top="{eyes.y}%"
						style:width="{eyes.width}%"
						style:rotate="{eyes.tilt}deg"
					>
						<Specs />
					</span>
				{/if}
			</picture>
		</span>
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

	.clip {
		--own-ratio: 1;
	}

	.travels {
		view-transition-name: frame;
	}

	.canvas {
		position: relative;
		display: block;
		overflow: hidden;
		aspect-ratio: var(--art-ratio, var(--own-ratio));
		box-shadow: 0 0 0 3px #4d300a;
	}

	/* The whole picture, so that glasses can be placed on it; the canvas crops it. */
	.canvas picture {
		position: absolute;
		/* Faces are near the top of a portrait: cut a little there, and the rest from the bottom. */
		top: 12%;
		left: 0;
		translate: 0 -12%;
		width: 100%;
		aspect-ratio: var(--own-ratio);
		background-size: cover;
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.glasses {
		/* Halfway down the nose. */
		--slipped: translate(-46%, 28%) rotate(7deg);
		position: absolute;
		transform: translate(-50%, -50%);
		transition: transform 0.35s cubic-bezier(0.3, 1.9, 0.5, 1);
	}

	.slipped {
		transform: var(--slipped);
	}

	/* Slides down slowly, as they do, and gets pushed back up in a flick. */
	.slipping {
		animation: slip 6s 1.5s infinite;
	}

	@keyframes slip {
		0%,
		12%,
		100% {
			transform: translate(-50%, -50%);
		}
		75%,
		88% {
			transform: var(--slipped);
		}
		93% {
			transform: translate(-50%, -66%);
		}
	}

	.thumb {
		padding: 5px;
		box-shadow:
			inset 0 0 0 1px #7b500f,
			0 6px 9px -4px rgb(20 5 12 / 0.6);
	}

	.thumb img {
		height: auto;
		aspect-ratio: 4 / 5;
		box-shadow: 0 0 0 1px #4d300a;
	}
</style>
