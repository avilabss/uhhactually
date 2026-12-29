import { count, eq, lt, sql } from 'drizzle-orm';
import type { Database } from './db/index.ts';
import { attempts } from './db/schema.ts';

/** Per address in 24 hours. A shared office or school counts as one, so these are generous. */
export const PER_ADDRESS = { correct: 30, nerd: 300, report: 20 } as const;

export type Action = keyof typeof PER_ADDRESS;

/**
 * Counts one action, unless it's over a limit. `siteLimit` caps the whole site: that's what keeps
 * the AI bill bounded however many addresses ask.
 */
export async function admit(
	db: Database,
	action: Action,
	address: string,
	siteLimit = Infinity
): Promise<'ok' | 'address' | 'site'> {
	return db.transaction(async (tx) => {
		// One at a time per action, or requests sent together would all see a count below the limit.
		await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${action}))`);
		await tx.delete(attempts).where(lt(attempts.at, sql`now() - interval '1 day'`));

		const [{ site, own }] = await tx
			.select({
				site: count(),
				own: sql<number>`count(*) filter (where ${eq(attempts.address, address)})`.mapWith(Number)
			})
			.from(attempts)
			.where(eq(attempts.action, action));
		if (own >= PER_ADDRESS[action]) return 'address';
		if (site >= siteLimit) return 'site';

		await tx.insert(attempts).values({ action, address });
		return 'ok';
	});
}
