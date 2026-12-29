import { DATABASE_URL } from '$app/env/private';
import { attachDatabasePool } from '@vercel/functions';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';
import * as schema from './schema.ts';

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

const pool = new Pool({ connectionString: DATABASE_URL });
// Closes idle connections before Vercel suspends the function, which would leak them.
attachDatabasePool(pool);

export const db: Database = drizzle(pool, { schema });
