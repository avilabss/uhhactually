import { sql } from 'drizzle-orm';
import { bigserial, index, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import type { ArtId } from '../../art.ts';
import type { Line } from '../../chat.ts';
import type { Expert } from '../../experts.ts';

const time = (name: string) => timestamp(name, { withTimezone: true });

/** People scroll back in a chat for weeks, but nobody needs a joke about their lunch forever. */
export const IN_90_DAYS = sql`now() + interval '90 days'`;

/** Only jokes are kept. Sad messages and refused ones are answered and forgotten. */
export const corrections = pgTable(
	'corrections',
	{
		id: text().primaryKey(),
		claim: text().notNull(),
		/** From a screenshot: what led up to the claim, with the claim as its last line. */
		chat: jsonb().$type<Line[]>(),
		expert: text().$type<Expert>().notNull(),
		correction: text().notNull(),
		art: text().$type<ArtId>().notNull(),
		/** Fingerprint of the visitor who asked; null for the ones the site came with. */
		owner: text(),
		createdAt: time('created_at').notNull().defaultNow(),
		/** On the home page since; null while only people with the link can see it. */
		publishedAt: time('published_at'),
		/** When it goes, unless it's on the home page then. Set again whenever it leaves that. */
		expiresAt: time('expires_at').notNull().default(IN_90_DAYS),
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
