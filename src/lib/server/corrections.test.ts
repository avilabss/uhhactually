import { PGlite } from '@electric-sql/pglite';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeEach, expect, test } from 'vitest';
import type { Span } from '../spans.ts';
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

const today = { span: 'today', from: 0 } as const;
const onWall = async (id: string) =>
	(await wall(db, today)).entries.some((entry) => entry.id === id);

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
	expect((await wall(db, today)).entries.find((entry) => entry.id === id)?.art).toBe('mocking');
});

test('only its maker can delete a correction', async () => {
	const id = await make();
	await remove(db, id, 'someone else');
	expect(await find(db, id)).toBeDefined();

	await setNerd(db, id, 'fan', true);
	await remove(db, id, 'maker');
	expect(await find(db, id)).toBeUndefined();
});

test('a link-only correction goes after its time, and one on the wall stays', async () => {
	const [old, onTheWall, fresh] = [await make(), await make(), await make()];
	await setPublished(db, onTheWall, 'maker', true);
	for (const id of [old, onTheWall])
		await db
			.update(schema.corrections)
			.set({ expiresAt: sql`now() - interval '1 minute'` })
			.where(eq(schema.corrections.id, id));
	expect(await find(db, old, 'maker')).toBeUndefined();
	expect(await find(db, onTheWall)).toBeDefined();

	await make();
	const left = await db.select({ id: schema.corrections.id }).from(schema.corrections);
	expect(left.map(({ id }) => id)).not.toContain(old);
	expect(left.map(({ id }) => id)).toContain(fresh);

	// Taken off the wall, it gets its time again.
	await setPublished(db, onTheWall, 'maker', false);
	const { expiresAt } = await find(db, onTheWall);
	expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(89 * 24 * 60 * 60 * 1000);
});

test('nothing brings a correction back after its time', async () => {
	const id = await make();
	await db
		.update(schema.corrections)
		.set({ expiresAt: sql`now() - interval '1 minute'` })
		.where(eq(schema.corrections.id, id));
	await setPublished(db, id, 'maker', false);
	await setPublished(db, id, 'maker', true);
	expect(await find(db, id, 'maker')).toBeUndefined();
});

test('one that reports took off the wall goes 90 days later', async () => {
	const id = await make();
	await setPublished(db, id, 'maker', true);
	const expireNow = () =>
		db
			.update(schema.corrections)
			.set({ expiresAt: sql`now() - interval '1 minute'` })
			.where(eq(schema.corrections.id, id));
	await expireNow();
	for (const reporter of ['a', 'b', 'c']) await report(db, id, reporter);
	await make();
	expect(await find(db, id, 'maker')).toBeDefined();

	await expireNow();
	await make();
	const left = await db.select({ id: schema.corrections.id }).from(schema.corrections);
	expect(left.map(({ id }) => id)).not.toContain(id);
});

test('neither reports nor its maker give a link-only one more time', async () => {
	const id = await make();
	const { expiresAt } = await find(db, id, 'maker');
	await setPublished(db, id, 'maker', false);
	for (const reporter of ['a', 'b', 'c']) await report(db, id, reporter);
	expect(await find(db, id, 'maker')).toMatchObject({ hiddenAt: expect.any(Date), expiresAt });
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

test('the wall is ordered by the nerds of the time that was picked', async () => {
	const [day, week, month, ever] = [await make(), await make(), await make(), await make()];
	for (const id of [day, week, month, ever]) await setPublished(db, id, 'maker', true);
	// The longer ago, the bigger the pile.
	const piles = [
		[day, 1, 0],
		[week, 2, 3],
		[month, 3, 20],
		[ever, 4, 100]
	] as const;
	for (const [id, fans, daysAgo] of piles) {
		for (let fan = 0; fan < fans; fan++) await setNerd(db, id, `fan ${fan}`, true);
		await db
			.update(schema.nerds)
			.set({ at: sql`now() - ${daysAgo}::int * interval '1 day'` })
			.where(eq(schema.nerds.correctionId, id));
	}

	const first = async (span: Span) => (await wall(db, { span, from: 0 })).entries[0].id;
	expect(await first('today')).toBe(day);
	expect(await first('week')).toBe(week);
	expect(await first('month')).toBe(month);
	expect(await first('ever')).toBe(ever);
	// Nothing else got any today, so the favourites follow.
	expect((await wall(db, today)).entries[1].id).toBe(ever);
});

test('the wall comes in pages, each correction once, until there are no more', async () => {
	const seen: string[] = [];
	let from: number | undefined = 0;
	while (from !== undefined) {
		const page = await wall(db, { span: 'today', from });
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
	const [{ id }] = (await wall(db, today)).entries;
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
