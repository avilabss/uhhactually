import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeEach, expect, test } from 'vitest';
import {
	create,
	find,
	nerdsOf,
	remove,
	report,
	REPORTS_TO_HIDE,
	setNerd,
	setPublished,
	wall
} from './corrections.ts';
import type { Database } from './db/index.ts';
import * as schema from './db/schema.ts';
import { admit } from './limits.ts';

let db: Database;

beforeEach(async () => {
	const local = drizzle(new PGlite(), { schema });
	await migrate(local, { migrationsFolder: 'drizzle' });
	db = local;
});

const make = () =>
	create(db, {
		claim: 'I’m five minutes away',
		expert: 'The Physicist',
		correction: 'Uhh, actually, minutes are not a distance.',
		art: 'mocking',
		owner: 'maker'
	});

const onWall = async (id: string) => (await wall(db)).entries.some((entry) => entry.id === id);

test('a correction reaches the wall only when its maker puts it there', async () => {
	const id = await make();
	expect(await onWall(id)).toBe(false);

	await setPublished(db, id, 'someone else', true);
	expect(await onWall(id)).toBe(false);

	await setPublished(db, id, 'maker', true);
	expect(await onWall(id)).toBe(true);
});

test('a piece from a newer version of the site is replaced, not missing', async () => {
	const id = await make();
	await setPublished(db, id, 'maker', true);
	await db.execute(sql`update corrections set art = 'not hung yet' where id = ${id}`);

	expect((await find(db, id)).art).toBe('mocking');
	expect((await wall(db)).entries.find((entry) => entry.id === id)?.art).toBe('mocking');
});

test('only its maker can delete a correction', async () => {
	const id = await make();
	await remove(db, id, 'someone else');
	expect(await find(db, id)).toBeDefined();

	await setNerd(db, id, 'fan', true);
	await remove(db, id, 'maker');
	expect(await find(db, id)).toBeUndefined();
});

test('one visitor is one nerd, and can take it back', async () => {
	const id = await make();
	await setNerd(db, id, 'fan', true);
	await setNerd(db, id, 'fan', true);
	expect(await nerdsOf(db, id, 'fan')).toEqual({ total: 1, mine: true });
	expect(await nerdsOf(db, id, undefined)).toEqual({ total: 1, mine: false });

	await setNerd(db, id, 'fan', false);
	expect(await nerdsOf(db, id, 'fan')).toEqual({ total: 0, mine: false });
});

test('today’s nerds beat an older pile', async () => {
	const [old, fresh] = [await make(), await make()];
	for (const id of [old, fresh]) await setPublished(db, id, 'maker', true);
	for (const fan of ['a', 'b', 'c']) await setNerd(db, old, fan, true);
	await db.update(schema.nerds).set({ at: sql`now() - interval '2 days'` });
	await setNerd(db, fresh, 'a', true);

	expect((await wall(db)).entries.slice(0, 2).map((entry) => entry.id)).toEqual([fresh, old]);
});

test('the wall comes in pages, each correction once, until there are no more', async () => {
	const seen: string[] = [];
	let from: number | undefined = 0;
	while (from !== undefined) {
		const page = await wall(db, from);
		seen.push(...page.entries.map((entry) => entry.id));
		from = page.next;
	}
	expect(seen).toHaveLength(26);
	expect(new Set(seen).size).toBe(26);
});

test('enough different people reporting takes a correction down', async () => {
	const id = await make();
	for (let i = 0; i < REPORTS_TO_HIDE; i++) await report(db, id, 'the same person');
	expect(await find(db, id)).toBeDefined();

	for (let i = 1; i < REPORTS_TO_HIDE; i++) await report(db, id, `person ${i}`);
	expect(await find(db, id)).toBeUndefined();
	expect(await find(db, id, 'someone else')).toBeUndefined();
	expect(await find(db, id, 'maker')).toBeDefined();
});

test('reports can’t take down the corrections the site came with', async () => {
	const [{ id }] = (await wall(db)).entries;
	for (let i = 0; i < REPORTS_TO_HIDE; i++) await report(db, id, `person ${i}`);
	expect(await find(db, id)).toBeDefined();
});

test('the site limit holds across addresses, and a day later it’s free again', async () => {
	expect(await admit(db, 'correct', 'a', 2)).toBe('ok');
	expect(await admit(db, 'correct', 'b', 2)).toBe('ok');
	expect(await admit(db, 'correct', 'c', 2)).toBe('site');
	expect(await admit(db, 'nerd', 'c')).toBe('ok');

	await db.update(schema.attempts).set({ at: sql`now() - interval '25 hours'` });
	expect(await admit(db, 'correct', 'c', 2)).toBe('ok');
});

test('one address runs out without stopping the others', async () => {
	while ((await admit(db, 'report', 'a')) === 'ok');
	expect(await admit(db, 'report', 'a')).toBe('address');
	expect(await admit(db, 'report', 'b')).toBe('ok');
});
