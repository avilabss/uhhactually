// Not MediaRecorder: that films in real time, and in Firefox only makes WebM, which Instagram refuses.
import {
	BlobSource,
	BufferTarget,
	canEncodeVideo,
	CanvasSink,
	CanvasSource,
	Input,
	MP4,
	Mp4OutputFormat,
	Output,
	Quality
} from 'mediabunny';
import workerUrl from 'h264-mp4-encoder/worker?url';
import { art, artUrl, type ArtId, type Piece } from './art.ts';
import { type Line, nameAbove } from './chat.ts';
import { unbreakable } from './breaks.ts';
import { wallOf, type Expert } from './experts.ts';
import { storyTimes, wordDelay } from './timing.ts';

/** `chat` ends with the claim. */
export type Told = {
	claim: string;
	chat?: Line[];
	correction: string;
	expert: Expert;
	art: ArtId;
};

// What Instagram, TikTok, Snapchat and WhatsApp all show full screen. H.264 wants even sizes.
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
/**
 * Of the clips, which scripts/add-clip.sh makes. The four that go one way have up to 12.5, or 10.4: now
 * and then a picture is left out or stays, which doesn't show in old film.
 */
const CLIP_FPS = 12;
/** The apps put their own buttons and names above and below this. By eye, with room to spare. */
const TOP = 250;
const BOTTOM = HEIGHT - 340;

const INK = '#2b0f1b';
/** The page's `--mark`. */
const GOLD = '#ffc53d';

// The sizes, gaps and times here and below were set by eye, to look like the page.
const EDGE = 80;
const MOULDING = 32;
/** The site's address, with the gap below it. */
const ADDRESS = 90;
/** Around the claim, above and below together. */
const BUBBLE = 50;
/** From one message to the next. */
const BETWEEN = 16;
const ABOVE_FRAME = 40;
const BELOW_FRAME = 50;
/** Around the joke, above and below together, with the expert's name. */
const LABEL = 120;
/** From the nail down to the frame. */
const NAIL = 120;
/** Of the letter size, from one line to the next. */
const LINE = 1.14;
/**
 * Medium looks the same as high here, by eye, for half the size. Constant, or a Galaxy S22 Ultra takes
 * no notice of the quality, and a minute comes to 61 MB instead of 24.
 */
const ENCODING = { quality: new Quality('medium'), bitrateMode: 'constant' } as const;

type Progress = (part: number) => void;
type Stage = Awaited<ReturnType<typeof stage>>;
type Block = { lines: string[]; size: number; height: number; width: number };

/** Lays a text out in lines. In `font`, $ stands for the size. */
function wrap(
	ctx: CanvasRenderingContext2D,
	text: string,
	font: string,
	size: number,
	width: number
): Block {
	ctx.font = font.replace('$', `${size}px`);
	const fits = (line: string) => ctx.measureText(line.trimEnd()).width <= width;
	const lines = [''];
	for (const part of unbreakable(text)) {
		const last = lines.length - 1;
		if (fits(lines[last] + part)) lines[last] += part;
		else if (fits(part)) lines.push(part);
		// One word wider than the picture, as in "noooooo…".
		else
			for (const letter of part) {
				if (fits(lines[lines.length - 1] + letter)) lines[lines.length - 1] += letter;
				else lines.push(letter);
			}
	}
	const trimmed = lines.map((line) => line.trim()).filter(Boolean);
	return {
		lines: trimmed,
		size,
		height: trimmed.length * size * LINE,
		width: Math.max(...trimmed.map((line) => ctx.measureText(line).width))
	};
}

const between = (from: number, to: number, time: number) =>
	Math.min(1, Math.max(0, (time - from) / (to - from)));

/**
 * The page's `swing`: a picture that was just hung, still finding its level. In degrees; by eye, it
 * swings about three times and is still after two seconds.
 */
const swing = (time: number) => (time < 0 ? -7 : -7 * Math.exp(-2.6 * time) * Math.cos(8.5 * time));

/** The page's `Specs`, on its 44 by 20 grid. */
function drawGlasses(ctx: CanvasRenderingContext2D) {
	ctx.lineCap = 'round';
	ctx.lineWidth = 2.6;
	ctx.strokeStyle = '#14060c';
	ctx.fillStyle = 'rgb(255 255 255 / 0.22)';
	const rims = new Path2D();
	rims.roundRect(2, 3, 17, 14, 5);
	rims.roundRect(25, 3, 17, 14, 5);
	ctx.fill(rims);
	ctx.stroke(rims);
	ctx.stroke(new Path2D('M19 8.5q3-3 6 0'));
	ctx.lineWidth = 1.3;
	ctx.strokeStyle = 'rgb(255 255 255 / 0.75)';
	ctx.stroke(new Path2D('M6.5 11l4-4M29.5 11l4-4'));
}

async function loadImage(url: string) {
	const image = new Image();
	image.src = url;
	await image.decode();
	return image;
}

/**
 * The size of the letters and of the picture, by eye: short jokes get a big picture, long ones the
 * room they need. Tried from the top; the last fits 200 characters of claim and 200 of joke when
 * each is as wide as a Japanese one.
 */
const SIZES = [
	[78, 860],
	[74, 740],
	[70, 640],
	[60, 620],
	[50, 580],
	[42, 540],
	[36, 460],
	[30, 380]
];
/** The same with a chat above it, where the letters matter more than the picture. */
const SIZES_WITH_CHAT = [
	[66, 640],
	[60, 520],
	[54, 420]
];

/**
 * Works out where everything goes, and returns what draws one moment of it, and after how many seconds
 * all has been said. `ctx` is only for measuring. `draw` can go to any moment, on a canvas of any size with
 * the story's shape; `ratio` is the picture's height for its width.
 */
async function stage(
	ctx: CanvasRenderingContext2D,
	{ claim, chat = [{ mine: false, text: claim }], correction, expert, art: id }: Told
) {
	const css = getComputedStyle(document.documentElement);
	const serif = `900 $ ${css.getPropertyValue('--serif')}`;
	const sans = `500 $ ${css.getPropertyValue('--sans')}`;
	// Only fonts the page has used are there already, and only for the letters it used.
	await Promise.all([
		document.fonts.load(
			serif.replace('$', '60px'),
			correction + chat.map(({ name = '' }) => name).join('')
		),
		document.fonts.load(sans.replace('$', '60px'), chat.map(({ text }) => text).join(''))
	]);

	const piece: Piece = art[id];
	const glasses = piece.eyes;

	/** A name is a little smaller than what they say. */
	const nameFont = (size: number) => serif.replace('$', `${size * 0.8}px`);
	let bubbles!: (Block & { mine: boolean; name?: string; above: number })[],
		joke!: Block,
		height!: number,
		frame!: number;
	function lay(lines: Line[], size: number, side: number) {
		frame = side;
		bubbles = lines.map(({ mine, text }, index) => {
			// What led up to it is smaller.
			const letters = Math.min(56, size) * (index < lines.length - 1 ? 0.8 : 1);
			const block = wrap(ctx, text, sans, letters, 800);
			const name = nameAbove(lines, index);
			if (!name) return { ...block, mine, above: 0 };
			ctx.font = nameFont(letters);
			const width = Math.max(block.width, ctx.measureText(name).width);
			const above = letters * LINE;
			return { ...block, mine, name, above, width, height: block.height + above };
		});
		joke = wrap(ctx, correction, serif, size, 820);
		const said = bubbles.reduce((sum, bubble) => sum + bubble.height + BUBBLE + BETWEEN, -BETWEEN);
		height = ADDRESS + said + ABOVE_FRAME + frame + BELOW_FRAME + joke.height + LABEL;
		return height <= BOTTOM - TOP;
	}
	// A long chat loses its first messages before the letters get small.
	fitting: for (let first = 0; first < chat.length; first++)
		for (const [size, side] of first < chat.length - 1 ? SIZES_WITH_CHAT : SIZES)
			if (lay(chat.slice(first), size, side)) break fitting;

	const top = TOP + Math.max(0, (BOTTOM - TOP - height) / 2);

	const { jokeAt, spoken } = storyTimes(
		bubbles.map(({ lines }) => lines.join(' ')),
		correction
	);

	function draw(
		ctx: CanvasRenderingContext2D,
		time: number,
		picture: CanvasImageSource,
		ratio: number
	) {
		const scale = ctx.canvas.width / WIDTH;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		ctx.globalAlpha = 1;
		ctx.fillStyle = wallOf(expert);
		ctx.fillRect(0, 0, WIDTH, HEIGHT);
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'center';

		let y = top;
		ctx.font = serif.replace('$', '58px');
		ctx.fillStyle = GOLD;
		ctx.fillText('uhhactually.com', WIDTH / 2, y + 30);
		y += ADDRESS;

		// What was said, as in the chat it came from. There from the first frame, which apps show as the
		// cover. One message is in the middle; several are on their own sides, like the label's edges.
		bubbles.forEach((said, index) => {
			const width = said.width + 80;
			const tall = said.height + BUBBLE;
			const x =
				bubbles.length === 1 ? (WIDTH - width) / 2 : said.mine ? WIDTH - EDGE - width : EDGE;
			ctx.fillStyle = '#fff';
			ctx.beginPath();
			ctx.roundRect(x, y, width, tall, said.mine ? [44, 44, 10, 44] : [44, 44, 44, 10]);
			ctx.fill();
			if (said.mine) {
				// The page's tint for them.
				ctx.fillStyle = `color-mix(in srgb, ${wallOf(expert)} 20%, transparent)`;
				ctx.fill();
			}
			if (said.name) {
				ctx.fillStyle = wallOf(expert);
				ctx.font = nameFont(said.size);
				ctx.textAlign = 'left';
				ctx.fillText(said.name, x + 40, y + BUBBLE / 2 + said.above / 2);
				ctx.textAlign = 'center';
			}
			ctx.fillStyle = INK;
			ctx.font = sans.replace('$', `${said.size}px`);
			const from = y + BUBBLE / 2 + said.above;
			said.lines.forEach((line, row) =>
				ctx.fillText(line, x + width / 2, from + (row + 0.5) * said.size * LINE)
			);
			y += tall + (index < bubbles.length - 1 ? BETWEEN : ABOVE_FRAME);
		});

		// The frame hangs from a nail above it.
		ctx.save();
		ctx.translate(WIDTH / 2, y - NAIL);
		ctx.rotate((swing(time - 0.2) * Math.PI) / 180);
		ctx.translate(-frame / 2, NAIL);
		const gilding = ctx.createLinearGradient(0, 0, frame, frame);
		for (const [stop, colour] of [
			[0, '#f6dc8c'],
			[0.28, '#a9771d'],
			[0.5, '#efcd6b'],
			[0.74, '#8a5c14'],
			[1, '#e6bf58']
		] as const)
			gilding.addColorStop(stop, colour);
		ctx.shadowColor = 'rgb(20 5 12 / 0.6)';
		ctx.shadowBlur = 45;
		ctx.shadowOffsetY = 32;
		ctx.fillStyle = gilding;
		ctx.fillRect(0, 0, frame, frame);
		ctx.shadowColor = 'transparent';
		ctx.fillStyle = '#4d300a';
		ctx.fillRect(MOULDING - 7, MOULDING - 7, frame - 2 * MOULDING + 14, frame - 2 * MOULDING + 14);
		const inside = frame - 2 * MOULDING;
		ctx.beginPath();
		ctx.rect(MOULDING, MOULDING, inside, inside);
		ctx.clip();
		// Faces are near the top of a portrait: cut a little there and the rest below, as on the page.
		ctx.translate(MOULDING, MOULDING - (inside * ratio - inside) * 0.12);
		ctx.drawImage(picture, 0, 0, inside, inside * ratio);
		if (glasses) {
			// They come down from the ceiling once the joke has been told.
			const fall = between(spoken, spoken + 0.35, time);
			if (fall) {
				const scale = (inside * glasses.width) / 100 / 44;
				ctx.translate(
					(inside * glasses.x) / 100,
					((inside * ratio * glasses.y) / 100) * (1 - (1 - fall) ** 2)
				);
				ctx.rotate((glasses.tilt * Math.PI) / 180);
				ctx.scale(scale, scale);
				ctx.translate(-22, -10);
				drawGlasses(ctx);
			}
		}
		ctx.restore();
		y += frame + BELOW_FRAME;

		// The label, and on it the joke, word by word.
		const label = { x: EDGE, width: WIDTH - 2 * EDGE, height: joke.height + LABEL };
		ctx.globalAlpha = between(jokeAt - 0.4, jokeAt - 0.15, time);
		ctx.fillStyle = '#fff';
		ctx.fillRect(label.x, y, label.width, label.height);
		ctx.fillStyle = INK;
		ctx.font = serif.replace('$', `${joke.size}px`);
		let word = 0;
		joke.lines.forEach((line, index) => {
			// Revealed in the order they're read, each in its place on the finished line.
			const middle = y + 30 + (index + 0.5) * joke.size * LINE;
			const parts = line.split(' ');
			const shown = parts.filter((_, part) => time >= jokeAt + wordDelay(word + part)).length;
			word += parts.length;
			if (!shown) return;
			ctx.save();
			const width = ctx.measureText(line).width;
			if (shown < parts.length) {
				const visible = ctx.measureText(parts.slice(0, shown).join(' ')).width;
				const left = WIDTH / 2 - width / 2;
				// Arabic and Hebrew start on the right.
				const fromRight = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(line);
				ctx.beginPath();
				ctx.rect(fromRight ? left + width - visible : left, y, visible, label.height);
				ctx.clip();
			}
			ctx.fillText(line, WIDTH / 2, middle);
			ctx.restore();
		});
		ctx.font = sans.replace('$', '38px');
		ctx.fillText(expert, WIDTH / 2, y + label.height - 45);
	}

	// From here on only the clip moves: the frame has hung still for most of a second, and the glasses,
	// which take 0.35 seconds, are down.
	return { settled: Math.max(3, spoken + 0.5), draw };
}

/** Those with the same `number` look the same. */
type Shot = { picture: CanvasImageSource; ratio: number; number: number };

/** The clip, over and over. */
async function* decoded(clip: Blob, frames: number): AsyncGenerator<Shot> {
	using input = new Input({ formats: [MP4], source: new BlobSource(clip) });
	const track = (await input.getPrimaryVideoTrack())!;
	const length = await track.computeDuration();
	// Three: the one being drawn, and room for the decoder to work ahead.
	const sink = new CanvasSink(track, { poolSize: 3 });
	const times = Array.from({ length: frames }, (_, frame) => (frame / FPS) % length);
	for await (const shot of sink.canvasesAtTimestamps(times))
		yield { picture: shot!.canvas, ratio: 1, number: shot!.timestamp };
}

/**
 * The same for a browser that only decodes films in a video element. Firefox on Android draws nothing
 * when a 2D canvas or an ImageBitmap gets one of those, but WebGL can read it.
 */
async function* played(
	clip: Blob,
	oneWay: boolean,
	frames: number,
	signal: AbortSignal
): AsyncGenerator<Shot> {
	const video = document.createElement('video');
	const url = URL.createObjectURL(clip);
	const next = (event: string) =>
		new Promise<void>((resolve, reject) => {
			signal.throwIfAborted();
			const over = new AbortController();
			const listen = (target: EventTarget, name: string, then: () => void) =>
				target.addEventListener(name, () => (over.abort(), then()), { signal: over.signal });
			listen(video, event, resolve);
			listen(video, 'error', () => reject(video.error));
			listen(signal, 'abort', () => reject(signal.reason));
		});
	const gl = document.createElement('canvas').getContext('webgl');
	if (!gl) throw new Error('No WebGL');
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());

	// `gl` again, because TypeScript forgets in here that there is one.
	async function find(gl: WebGLRenderingContext, number: number) {
		// To the middle of the picture, as rounding could land on the one before.
		const there = next('seeked');
		video.currentTime = (number + 0.5) / CLIP_FPS;
		await there;
		const { videoWidth: width, videoHeight: height } = video;
		const shot = new ImageData(width, height);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
		const pixels = new Uint8Array(shot.data.buffer);
		gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		// It doesn't throw, and the picture frame would stay empty.
		const wrong = gl.getError();
		if (wrong) throw new Error(`WebGL: ${wrong}`);
		return createImageBitmap(shot);
	}

	// Finding one takes up to a fifth of a second, more towards the end, so only once each. They're
	// 1.3 MB, and no clip has more than 75, not counting those that go backwards.
	const shots: ImageBitmap[] = [];
	try {
		video.muted = true;
		video.preload = 'auto';
		video.src = url;
		await next('loadeddata');
		const last = Math.round(video.duration * CLIP_FPS) - 1;
		for (let frame = 0; frame < frames; frame++) {
			const at = Math.min(last, Math.floor(((frame / FPS) % video.duration) * CLIP_FPS));
			const number = oneWay ? at : Math.min(at, last - at);
			shots[number] ??= await find(gl, number);
			yield { picture: shots[number], ratio: 1, number };
		}
	} finally {
		for (const shot of shots) shot?.close();
		video.removeAttribute('src');
		URL.revokeObjectURL(url);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

/** A painting stays as it is. */
async function* still(id: ArtId, frames: number): AsyncGenerator<Shot> {
	const picture = await loadImage(artUrl(id, '.webp'));
	for (let frame = 0; frame < frames; frame++)
		yield { picture, ratio: picture.height / picture.width, number: 0 };
}

type Camera = {
	/** Films what's on the canvas now. */
	shoot: (frame: number) => Promise<unknown>;
	/** The film. Undefined when it came out empty. */
	develop: () => Promise<BlobPart | undefined>;
	/** Afterwards, also when it went wrong. */
	putAway: () => unknown;
};

/** The browser's own encoder. */
async function browserCamera(canvas: HTMLCanvasElement): Promise<Camera> {
	const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
	let packets = 0;
	const source = new CanvasSource(canvas, {
		codec: 'avc',
		...ENCODING,
		onEncodedPacket: (_, meta) => {
			packets++;
			// Safari 27 makes a film with limited range and says that it's full, which turns white to grey.
			// The film itself doesn't tell which it is, so this goes by who made the browser's engine.
			// Mediabunny writes `meta` into the file after this. It doesn't promise that: check on an iPhone
			// after an update that the file still says `tv` in ffprobe.
			const colours = meta?.decoderConfig?.colorSpace;
			if (colours?.fullRange && navigator.vendor.startsWith('Apple'))
				meta!.decoderConfig!.colorSpace = { ...colours, fullRange: false };
		}
	});
	output.addVideoTrack(source, { frameRate: FPS });
	await output.start();
	return {
		shoot: (frame) => source.add(frame / FPS, 1 / FPS),
		async develop() {
			await output.finalize();
			return packets ? output.target.buffer! : undefined;
		},
		// Phones have only a few encoders, and the next try needs one.
		putAway: () => output.state !== 'finalized' && output.cancel()
	};
}

/** An encoder of our own, for browsers without one: slower, and another 100 kB to load. */
async function softwareCamera(canvas: HTMLCanvasElement): Promise<Camera> {
	const { createH264MP4WorkerEncoder } = await import('h264-mp4-encoder/slim');
	const encoder = await createH264MP4WorkerEncoder({
		width: canvas.width,
		height: canvas.height,
		frameRate: FPS,
		// Both by eye. Drawing takes longer than this, so a higher speed gains nothing.
		speed: 4,
		quantizationParameter: 22,
		// 3 MB each. By default it's up to 500 MB, which was no faster than this on two phones.
		maxQueuedFrames: 40,
		// Keeps it off the graphics chip, as `onPaper` does.
		gpu: false,
		// From the site itself, because its security policy forbids scripts from anywhere else.
		worker: workerUrl
	});
	return {
		shoot: () => encoder.addFrame(canvas),
		develop: async () => (await encoder.finalize()) as Uint8Array<ArrayBuffer>,
		putAway: () => encoder.delete()
	};
}

async function film(
	ctx: CanvasRenderingContext2D,
	camera: Camera,
	{ draw, settled }: Stage,
	shots: AsyncGenerator<Shot>,
	frames: number,
	progress: Progress,
	signal: AbortSignal
) {
	try {
		let frame = 0;
		let drawn: number | undefined;
		for await (const { picture, ratio, number } of shots) {
			signal.throwIfAborted();
			const time = frame / FPS;
			// Drawing takes an old phone longer than the rest, if its graphics chip can't help.
			if (time < settled || number !== drawn) draw(ctx, time, picture, ratio);
			drawn = number;
			await camera.shoot(frame);
			progress(++frame / frames);
		}
		return await camera.develop();
	} finally {
		await camera.putAway();
	}
}

/**
 * A canvas that isn't drawn by the graphics chip: on a Galaxy S22 Ultra, Firefox 162 draws stripes
 * there instead of the claim, and leaves the picture out.
 */
function onPaper() {
	const canvas = document.createElement('canvas');
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	return canvas.getContext('2d', { alpha: false, willReadFrequently: true })!;
}

/**
 * Draws a correction as a film for a story, on the visitor's own device. Where even our own encoder
 * fails, it's a picture.
 */
export async function makeStory(
	told: Told,
	seconds: number,
	progress: Progress,
	signal: AbortSignal
): Promise<File> {
	const piece: Piece = art[told.art];
	const canvas = document.createElement('canvas');
	const ctx = canvas.getContext('2d', { alpha: false })!;
	const scenes = await stage(ctx, told);
	const frames = seconds * FPS;
	let clip: Blob | undefined;
	if (piece.clip) {
		// Outside the `try` below: without a connection, trying again helps and another size doesn't.
		const response = await fetch(artUrl(told.art, '-story.mp4'), { signal });
		if (!response.ok) throw new Error(`No clip: ${response.status}`);
		clip = await response.blob();
	}
	const made = (film: BlobPart) => new File([film], 'uhhactually.mp4', { type: 'video/mp4' });

	// Safari on iOS 16 says that it can make the full size, and then makes nothing. 720p works there.
	for (const scale of [1, 2 / 3]) {
		canvas.width = WIDTH * scale;
		canvas.height = HEIGHT * scale;
		const size = { width: canvas.width, height: canvas.height, ...ENCODING };
		if (!(await canEncodeVideo('avc', size))) continue;
		try {
			const camera = await browserCamera(canvas);
			const shots = clip ? decoded(clip, frames) : still(told.art, frames);
			const result = await film(ctx, camera, scenes, shots, frames, progress, signal);
			if (result) return made(result);
		} catch (cause) {
			signal.throwIfAborted();
			// A browser can also promise a size and then fail at it. The next one may work.
			console.error(cause);
		}
	}

	// Firefox on Android has no encoder, and no decoder outside of a video element. A browser can also
	// have one that fails.
	const sources: (() => AsyncGenerator<Shot>)[] = [];
	const { oneWay = false } = piece;
	if (clip) {
		const loop = clip;
		if ('VideoDecoder' in window) sources.push(() => decoded(loop, frames));
		sources.push(() => played(loop, oneWay, frames, signal));
	} else sources.push(() => still(told.art, frames));
	for (const shots of sources)
		try {
			const paper = onPaper();
			const camera = await softwareCamera(paper.canvas);
			return made((await film(paper, camera, scenes, shots(), frames, progress, signal))!);
		} catch (cause) {
			signal.throwIfAborted();
			console.error(cause);
		}

	const paper = onPaper();
	const image = await loadImage(artUrl(told.art, piece.clip ? '-still.webp' : '.webp'));
	scenes.draw(paper, scenes.settled, image, image.height / image.width);
	const blob = await new Promise<Blob>((resolve, reject) =>
		paper.canvas.toBlob(
			(made) => (made ? resolve(made) : reject(new Error('No picture'))),
			'image/jpeg'
		)
	);
	return new File([blob], 'uhhactually.jpg', { type: blob.type });
}
