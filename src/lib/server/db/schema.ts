import { sql } from 'drizzle-orm';
import {
	type AnyPgColumn,
	bigserial,
	index,
	pgTable,
	primaryKey,
	text,
	timestamp
} from 'drizzle-orm/pg-core';
import type { ArtId } from '../../art.ts';
import type { Expert } from '../../experts.ts';
import type { Level } from '../../levels.ts';

const time = (name: string) => timestamp(name, { withTimezone: true });

/** Only jokes are kept. Sad messages and refused ones are answered and forgotten. */
export const corrections = pgTable(
	'corrections',
	{
		id: text().primaryKey(),
		claim: text().notNull(),
		level: text().$type<Level>().notNull(),
		expert: text().$type<Expert>().notNull(),
		correction: text().notNull(),
		art: text().$type<ArtId>().notNull(),
		/** The correction this one corrects. Its text is this one's claim, so they're deleted together. */
		parentId: text('parent_id').references((): AnyPgColumn => corrections.id, {
			onDelete: 'cascade'
		}),
		/** Fingerprint of the visitor who asked; null for the ones the site came with. */
		owner: text(),
		createdAt: time('created_at').notNull().defaultNow(),
		/** On the home page since; null while only people with the link can see it. */
		publishedAt: time('published_at'),
		/** Taken down after reports. */
		hiddenAt: time('hidden_at')
	},
	(table) => [
		index('corrections_wall')
			.on(table.publishedAt)
			.where(sql`${table.publishedAt} is not null`)
	]
);

const forCorrection = () =>
	text('correction_id')
		.notNull()
		.references(() => corrections.id, { onDelete: 'cascade' });

export const nerds = pgTable(
	'nerds',
	{
		correctionId: forCorrection(),
		visitor: text().notNull(),
		at: time('at').notNull().defaultNow()
	},
	(table) => [primaryKey({ columns: [table.correctionId, table.visitor] })]
);

export const reports = pgTable(
	'reports',
	{
		correctionId: forCorrection(),
		/** Fingerprint of the IP address, so clearing cookies doesn't give someone a second vote. */
		reporter: text().notNull(),
		at: time('at').notNull().defaultNow()
	},
	(table) => [primaryKey({ columns: [table.correctionId, table.reporter] })]
);

/** What each address did in the last day, for the limits. Older rows are deleted as new ones come. */
export const attempts = pgTable(
	'attempts',
	{
		id: bigserial({ mode: 'number' }).primaryKey(),
		action: text().notNull(),
		address: text().notNull(),
		at: time('at').notNull().defaultNow()
	},
	(table) => [index('attempts_action_address').on(table.action, table.address)]
);
