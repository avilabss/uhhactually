<script lang="ts">
	import '../app.css';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { SITE } from '#lib/site.ts';

	let { children } = $props();

	// The frame on one page flies to its place on the next, in browsers that can do it.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<!-- Without the query: the home page answers to ?top= and ?from= too, and is one page to a search engine. -->
	<link rel="canonical" href="{SITE}{page.url.pathname}" />
	<meta property="og:site_name" content="uhhactually" />
</svelte:head>

<!-- From one correction straight to another, the second joke needs its own entrance. -->
{#key page.url.pathname}{@render children()}{/key}
