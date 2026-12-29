import { and, count, desc, eq, gt, isNotNull, isNull, lt, not, or, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { artIds, type ArtId } from '../art.ts';
import { spans, type Span } from '../spans.ts';
import type { Database } from './db/index.ts';
import { corrections, IN_90_DAYS, nerds, reports } from './db/schema.ts';

/** Enough people that one with a grudge can't take a joke down, few enough to act fast. */
export const REPORTS_TO_HIDE = 3;
/** A few screens on a phone. */
const WALL_PAGE = 8;

const visible = isNull(corrections.hiddenAt);
const onWall = and(visible, isNotNull(corrections.publishedAt))!;
const expired = and(not(onWall), lt(corrections.expiresAt, sql`now()`))!;

/** Its time starts when it leaves the wall. One that wasn't there keeps the date its page promised. */
const expiresOffWall = sql`case when ${corrections.publishedAt} is null then ${corrections.expiresAt} else ${IN_90_DAYS} end`;

export async function create(
	db: Database,
	values: Pick<
		typeof corrections.$inferInsert,
		'claim' | 'chat' | 'expert' | 'correction' | 'art' | 'owner'
	>
) {
	// Whoever makes a new one clears out the old ones, so there's no schedule to look after.
	await db.delete(corrections).where(expired);
	// 10 characters is 60 bits: a link nobody finds by guessing.
	const id = nanoid(10);
	await db.insert(corrections).values({ ...values, id });
	return id;
}

/**
 * A correction can have a piece that this version of the site doesn't know: after a rollback, or
 * while a new version is on its way in. It hangs something else then, rather than breaking the page.
 */
const hung = <Row extends { art: ArtId }>(row: Row): Row =>
	artIds.includes(row.art) ? row : { ...row, art: 'mocking' };

/** One that was taken down is still there for its owner, who may want to delete it. */
export async function find(db: Database, id: string, viewer?: string) {
	const [row] = await db
		.select()
		.from(corrections)
		.where(
			and(
				eq(corrections.id, id),
				not(expired),
				viewer ? or(visible, eq(corrections.owner, viewer)) : visible
			)
		);
	return row && hung(row);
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

export async function setPublished(db: Database, id: string, owner: string, on: boolean) {
	await db
		.update(corrections)
		.set(on ? { publishedAt: new Date() } : { publishedAt: null, expiresAt: expiresOffWall })
		.where(and(eq(corrections.id, id), eq(corrections.owner, owner), not(expired)));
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
		.set({ hiddenAt: new Date(), expiresAt: expiresOffWall })
		.where(and(eq(corrections.id, id), isNotNull(corrections.owner), visible));
}

/**
 * Most nerds in that time first; when it was quiet, the all-time favourites. The order moves while
 * people read, so the next page can repeat one from the last.
 */
export async function wall(db: Database, { span, from }: { span: Span; from: number }) {
	const total = count(nerds.visitor);
	const { days } = spans[span];
	const lately = days
		? sql`count(*) filter (where ${gt(nerds.at, sql`now() - ${days}::int * interval '1 day'`)})`
		: total;
	const rows = await db
		.select({
			id: corrections.id,
			claim: corrections.claim,
			chat: corrections.chat,
			correction: corrections.correction,
			expert: corrections.expert,
			art: corrections.art,
			nerds: total
		})
		.from(corrections)
		.leftJoin(nerds, eq(nerds.correctionId, corrections.id))
		.where(onWall)
		.groupBy(corrections.id)
		.orderBy(desc(lately), desc(total), desc(corrections.publishedAt), corrections.id)
		.offset(from)
		// One more than a page, to know whether there's another.
		.limit(WALL_PAGE + 1);
	return {
		span,
		entries: rows.slice(0, WALL_PAGE).map(hung),
		next: rows.length > WALL_PAGE ? from + WALL_PAGE : undefined
	};
}

export type WallPage = Awaited<ReturnType<typeof wall>>;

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
