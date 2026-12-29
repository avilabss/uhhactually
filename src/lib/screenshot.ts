/**
 * The longest side that's sent, in pixels. Small print in a phone's screenshot is still easy to read
 * at this size, and the AI counts it as about 1,500 tokens.
 */
export const LONGEST = 1568;

/** Makes a screenshot small enough to send, on the visitor's own device. Throws if it's no picture. */
export async function shrink(file: Blob): Promise<Blob> {
	const image = await createImageBitmap(file);
	// Some phones make one long picture of a whole chat. The end of it is what's being talked about.
	// One screen is up to 2.3 times as high as it's wide.
	const height = Math.min(image.height, image.width * 2.5);
	const scale = Math.min(1, LONGEST / Math.max(image.width, height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(image.width * scale);
	canvas.height = Math.round(height * scale);
	const ctx = canvas.getContext('2d', { alpha: false })!;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(
		image,
		0,
		image.height - height,
		image.width,
		height,
		0,
		0,
		canvas.width,
		canvas.height
	);
	image.close();
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('No picture'))),
			'image/jpeg',
			// Letters are still sharp, at about 100 kB.
			0.8
		)
	);
}
