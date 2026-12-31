<script lang="ts">
	import { art, artIds } from '#lib/art.ts';
	import { expertNames, RARE_ODDS } from '#lib/experts.ts';
	import Room from '#lib/components/Room.svelte';
	import { SITE } from '#lib/site.ts';

	// By credit, because two clips can come from one film.
	const credits = new Map(artIds.map((id) => [art[id].credit, art[id].source]));
	const title = 'How uhhactually works';
	const description = 'Who the experts are, what happens to what you type, and the art.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="{SITE}/about" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{SITE}/about" />
	<meta property="og:image" content="{SITE}/card.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<Room wall="#5a2a8c">
	<article>
		<h1>The fine print, which you will read</h1>

		<h2>The experts</h2>
		<p>
			They’re an AI, Claude, with {expertNames.length} hats, and a few more it only wears once in
			{RARE_ODDS} corrections. The pedantry is meant to be true, but it’s written for laughs: don’t settle
			a real argument with it, and never a medical one. The marks on the report card are made up.
		</p>

		<h2>What happens to what you type</h2>
		<ul>
			<li>
				It goes to Anthropic, through Vercel, to be corrected. So do who you say said it, the
				country you seem to be in and the time there, so that the jokes fit. We don’t keep those.
			</li>
			<li>
				A screenshot of a chat goes the same way, and we never keep it. We keep the few messages
				that are shown with the joke. Everyone in them gets a made-up name, and numbers and
				addresses are blacked out. The AI can miss one: look before you send it on.
			</li>
			<li>A correction gets a link that can’t be guessed. Whoever has the link can see it.</li>
			<li>It’s on the home page only if you put it there, and you can take it off again.</li>
			<li>
				If it isn’t on the home page, nobody can open it after 90 days. It’s deleted when someone
				makes the next correction.
			</li>
			<li>You can delete it sooner, from the browser you made it in.</li>
			<li>
				“Make it a story” makes the video on your own device. It goes nowhere until you share it.
			</li>
			<li>
				If you tell us something sad, you get a kind answer, and we don’t keep what you wrote.
			</li>
			<li>
				The preview picture is drawn on our server. If the claim has emoji, or letters our fonts
				don’t have, it fetches those from Google Fonts and jsDelivr.
			</li>
			<li>
				One cookie remembers which corrections are yours, from the first one you make or like. For
				the daily limits we keep a scrambled form of your IP address for a day; with a report, for
				as long as the correction exists.
			</li>
		</ul>

		<h2>If one is about you</h2>
		<p>
			Open it and choose “Report it”: after a few reports it comes down by itself. Or send the link
			to
			<a href="mailto:contact@avilabs.net">contact@avilabs.net</a>, and a person takes it down.
		</p>

		<h2>The art</h2>
		<p>
			Old paintings and silent films in the public domain, and films made by or for the American
			government to teach people things. None of these people agreed to this.
		</p>
		<ul>
			{#each credits as [credit, source] (credit)}
				<li><a href={source} rel="external">{credit}</a></li>
			{/each}
		</ul>
	</article>
</Room>

<style>
	article {
		max-width: 38rem;
	}

	h1 {
		font-size: 2.75rem;
	}

	h2 {
		margin: 1.8rem 0 0.5rem;
		font-size: 1.5rem;
	}

	ul {
		margin: 0;
		padding-left: 1.2rem;
	}

	li {
		margin-bottom: 0.35rem;
	}
</style>
