import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export function connect(url: string): Db {
  // Small pool: every warm serverless instance holds its own.
  const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  pool.on("error", (err) => console.error("Idle database connection failed:", err.message));
  return drizzle(pool, { schema }) as unknown as Db;
}
