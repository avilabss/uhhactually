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

const make = async (parentId?: string) => {
	const id = await create(db, {
		parentId,
		claim: 'I’m five minutes away',
		level: 'smug',
		expert: 'The Physicist',
		correction: 'Uhh, actually, minutes are not a distance.',
		art: 'mocking',
		owner: 'maker'
	});
	return id!;
};

const onWall = async (id: string) => (await wall(db)).some((entry) => entry.id === id);

test('a correction reaches the wall only when its maker puts it there', async () => {
	const id = await make();
	expect(await onWall(id)).toBe(false);

	await setPublished(db, id, 'someone else', true);
	expect(await onWall(id)).toBe(false);

	await setPublished(db, id, 'maker', true);
	expect(await onWall(id)).toBe(true);
});

test('a reply stays off the wall, and goes when the original goes', async () => {
	const original = await make();
	const reply = await make(original);
	await setPublished(db, reply, 'maker', true);
	expect(await onWall(reply)).toBe(false);

	await remove(db, original, 'maker');
	expect(await find(db, reply)).toBeUndefined();
});

test('a reply to something deleted meanwhile is dropped', async () => {
	expect(await make('deleted-id')).toBeUndefined();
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

	expect((await wall(db)).slice(0, 2).map((entry) => entry.id)).toEqual([fresh, old]);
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

test('a takedown covers the replies, also one written later', async () => {
	const id = await make();
	const reply = await make(await make(id));
	for (let i = 0; i < REPORTS_TO_HIDE; i++) await report(db, id, `person ${i}`);

	for (const quoting of [reply, await make(id)]) {
		expect(await find(db, quoting)).toBeUndefined();
		expect(await find(db, quoting, 'maker')).toMatchObject({ takenDown: true });
	}
});

test('reports can’t take down the corrections the site came with', async () => {
	const [{ id }] = await wall(db);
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
