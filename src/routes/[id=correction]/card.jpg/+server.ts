import { read } from '$app/server';
import alegreya from '@fontsource/alegreya/files/alegreya-latin-900-normal.woff2?url';
import alegreyaSans from '@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2?url';
import alegreyaSansExt from '@fontsource/alegreya-sans/files/alegreya-sans-latin-ext-500-normal.woff2?url';
import { error } from '@sveltejs/kit';
import { ImageResponse } from '@vercel/og';
import sharp from 'sharp';
import type { Line } from '#lib/chat.ts';
import { wallOf } from '#lib/experts.ts';
import { clip } from '#lib/server/clip.ts';
import { find } from '#lib/server/corrections.ts';
import { db } from '#lib/server/db/index.ts';
import type { RequestHandler } from './$types';

const cards = import.meta.glob<string>('#lib/server/cards/*.jpg', {
	eager: true,
	query: '?url',
	import: 'default'
});

const bytes = (url: string) => read(url).arrayBuffer();
const box = (style: object, children: unknown) => ({ type: 'div', props: { style, children } });

/** In characters. A longer claim needs five lines at the big size and crowds the punchline. */
const SHORT = 90;

/** The card's fonts have no black bar for what the AI blacked out. */
const blank = (text: string) => text.replace(/█+/g, '____');

/** The picture chat apps show with a link. It stops before the correction: that's behind the tap. */
export const GET: RequestHandler = async ({ params }) => {
	const correction = await find(db, params.id);
	if (!correction) error(404);

	const card = Object.entries(cards).find(([path]) => path.endsWith(`/${correction.art}.jpg`));
	const art = Buffer.from(await bytes(card![1])).toString('base64');
	const { chat } = correction;
	const claim = blank(correction.claim);
	// What it answers to, if there's room for that.
	const before = claim.length > SHORT ? undefined : chat?.at(-2);
	const by = (line?: Line) => (line?.name ? `${line.name}: ` : '');

	const png = new ImageResponse(
		box(
			{
				display: 'flex',
				width: '100%',
				height: '100%',
				background: wallOf(correction.expert),
				color: '#fff'
			},
			[
				{
					type: 'img',
					props: {
						src: `data:image/jpeg;base64,${art}`,
						// The art's own size, a little over a third of the card.
						width: 456,
						height: 630,
						style: { flexShrink: 0 }
					}
				},
				box(
					{
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'center',
						flex: 1,
						// A claim can be one very long word.
						minWidth: 0,
						wordBreak: 'break-word',
						padding: 60
					},
					[
						...(before
							? [
									box(
										{
											fontFamily: 'Alegreya Sans',
											fontSize: 34,
											lineHeight: 1.2,
											marginBottom: 20,
											opacity: 0.8
										},
										by(before) + clip(blank(before.text), SHORT)
									)
								]
							: []),
						box(
							{
								fontFamily: 'Alegreya Sans',
								fontSize: claim.length > SHORT ? 38 : 50,
								lineHeight: 1.2
							},
							`${by(chat?.at(-1))}“${claim}”`
						),
						box(
							{ fontFamily: 'Alegreya', fontSize: 92, letterSpacing: -2, marginTop: 28 },
							'Uhh, actually…'
						)
					]
				)
			]
		) as unknown as ConstructorParameters<typeof ImageResponse>[0],
		{
			width: 1200,
			height: 630,
			fonts: [
				{ name: 'Alegreya', data: await bytes(alegreya), weight: 900 },
				{ name: 'Alegreya Sans', data: await bytes(alegreyaSans), weight: 500 },
				{ name: 'Alegreya Sans', data: await bytes(alegreyaSansExt), weight: 500 }
			]
		}
	);
	// As PNG it's about 550 kB, and WhatsApp drops pictures around 600 kB.
	const jpeg = await sharp(await png.arrayBuffer())
		.jpeg({ quality: 85 })
		.toBuffer();
	return new Response(new Uint8Array(jpeg), {
		headers: {
			'content-type': 'image/jpeg',
			// Drawn again each time, in about 0.1 s. Not in Vercel's cache, or the picture would outlive a deleted correction.
			'cache-control': 'private, max-age=3600',
			// The page says noindex when it's link-only, but a picture can be found without its page.
			'x-robots-tag': 'noindex'
		}
	});
};
