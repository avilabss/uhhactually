import {
	and,
	count,
	desc,
	DrizzleQueryError,
	eq,
	getTableColumns,
	gt,
	isNotNull,
	isNull,
	sql
} from 'drizzle-orm';
import { nanoid } from 'nanoid';
import type { Database } from './db/index.ts';
import { corrections, nerds, reports } from './db/schema.ts';

/** Enough people that one with a grudge can't take a joke down, few enough to act fast. */
export const REPORTS_TO_HIDE = 3;
const WALL_SIZE = 12;

const visible = isNull(corrections.hiddenAt);
const onWall = and(visible, isNotNull(corrections.publishedAt));

/** Gives the new ID, or nothing if the correction it replies to was deleted meanwhile. */
export async function create(
	db: Database,
	values: Omit<typeof corrections.$inferInsert, 'id' | 'createdAt' | 'publishedAt' | 'hiddenAt'>
) {
	// 10 characters is 60 bits: a link nobody finds by guessing.
	const id = nanoid(10);
	try {
		await db.insert(corrections).values({ ...values, id });
	} catch (error) {
		const cause = error instanceof DrizzleQueryError ? error.cause : undefined;
		// Postgres's foreign_key_violation; the parent is the only foreign key here.
		if (cause && 'code' in cause && cause.code === '23503') return undefined;
		throw error;
	}
	return id;
}

/**
 * One that was taken down is still there for its owner, who may want to delete it. A reply quotes
 * what it answers, so it's down as long as anything above it is.
 */
export async function find(db: Database, id: string, viewer?: string) {
	const [row] = await db
		.select({
			...getTableColumns(corrections),
			takenDown: sql<boolean>`(
				with recursive thread as (
					select parent_id, hidden_at from corrections where id = ${id}
					union all
					select above.parent_id, above.hidden_at
					from corrections above join thread on above.id = thread.parent_id
				)
				select bool_or(hidden_at is not null) from thread
			)`
		})
		.from(corrections)
		.where(eq(corrections.id, id));
	if (row?.takenDown && (!viewer || row.owner !== viewer)) return undefined;
	return row;
}

export async function nerdsOf(db: Database, id: string, visitor: string | undefined) {
	const [row] = await db
		.select({
			total: count(),
			mine: sql<boolean>`coalesce(bool_or(${nerds.visitor} = ${visitor ?? ''}), false)`
		})
		.from(nerds)
		.where(eq(nerds.correctionId, id));
	return row;
}

export async function setNerd(db: Database, id: string, visitor: string, on: boolean) {
	if (on) await db.insert(nerds).values({ correctionId: id, visitor }).onConflictDoNothing();
	else await db.delete(nerds).where(and(eq(nerds.correctionId, id), eq(nerds.visitor, visitor)));
}

/** A reply can't be published: its claim is someone else's correction, which may be link-only. */
export async function setPublished(db: Database, id: string, owner: string, on: boolean) {
	await db
		.update(corrections)
		.set({ publishedAt: on ? new Date() : null })
		.where(and(eq(corrections.id, id), eq(corrections.owner, owner), isNull(corrections.parentId)));
}

export async function remove(db: Database, id: string, owner: string) {
	await db.delete(corrections).where(and(eq(corrections.id, id), eq(corrections.owner, owner)));
}

export async function report(db: Database, id: string, reporter: string) {
	await db.insert(reports).values({ correctionId: id, reporter }).onConflictDoNothing();
	const [{ total }] = await db
		.select({ total: count() })
		.from(reports)
		.where(eq(reports.correctionId, id));
	if (total < REPORTS_TO_HIDE) return;
	// The ones the site came with have no owner and were read before they went in.
	await db
		.update(corrections)
		.set({ hiddenAt: new Date() })
		.where(and(eq(corrections.id, id), isNotNull(corrections.owner), visible));
}

/** Most nerds in the last day first; a quiet day falls back to the all-time favourites. */
export async function wall(db: Database) {
	const total = count(nerds.visitor);
	const today = sql`count(*) filter (where ${gt(nerds.at, sql`now() - interval '1 day'`)})`;
	return db
		.select({
			id: corrections.id,
			claim: corrections.claim,
			correction: corrections.correction,
			art: corrections.art,
			nerds: total
		})
		.from(corrections)
		.leftJoin(nerds, eq(nerds.correctionId, corrections.id))
		.where(onWall)
		.groupBy(corrections.id)
		.orderBy(desc(today), desc(total), desc(corrections.publishedAt))
		.limit(WALL_SIZE);
}

/** One from the wall, for when the experts can't answer. */
export async function anyFromWall(db: Database) {
	const [row] = await db
		.select({ id: corrections.id })
		.from(corrections)
		.where(onWall)
		.orderBy(sql`random()`)
		.limit(1);
	return row?.id;
}
