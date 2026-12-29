<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<!-- The address has no comma. A proofreader has put it in. -->
<a href={resolve('/')} aria-label="uhhactually, home">
	uhh<span>
		,<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 14 11 2l10 11" /></svg>
	</span>actually
</a>

<style>
	a {
		font: 900 1.75rem/1 var(--serif);
		letter-spacing: -0.02em;
		white-space: nowrap;
		text-decoration: none;
	}

	span {
		position: relative;
		display: inline-block;
		width: 0.42em;
		color: var(--mark, var(--pencil));
	}

	svg {
		position: absolute;
		left: -0.09em;
		top: 1.08em;
		width: 0.5em;
		height: 0.3em;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-width: 3.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
