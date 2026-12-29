import { json } from '@sveltejs/kit';
import { wall } from '#lib/server/corrections.ts';
import { db } from '#lib/server/db/index.ts';
import { partOfWall } from '#lib/server/part-of-wall.ts';
import type { RequestHandler } from './$types';

/** The next page of the wall, for the list that grows as you scroll. */
export const GET: RequestHandler = async ({ url }) => json(await wall(db, partOfWall(url)));
