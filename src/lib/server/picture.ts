import sharp from 'sharp';
import { LONGEST } from '../screenshot.ts';

/** What `shrink` sends is about 100 kB. More than this wasn't made by our page. */
export const PICTURE_MAX = 2_000_000;

/**
 * Checks that an upload is the JPEG our page makes, and draws it again, so that only the picture
 * itself goes on to the AI. Undefined when it isn't one.
 */
export async function cleanPicture(file: File): Promise<Buffer | undefined> {
	if (file.size > PICTURE_MAX) return;
	try {
		const picture = sharp(await file.arrayBuffer(), { limitInputPixels: LONGEST ** 2 });
		if ((await picture.metadata()).format !== 'jpeg') return;
		// A little better than what came in, so the second time loses nothing anyone can see.
		return await picture.jpeg({ quality: 85 }).toBuffer();
	} catch {
		// Not a picture, whatever it says.
		return;
	}
}
