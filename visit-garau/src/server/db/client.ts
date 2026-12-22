import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

// Tests always use TEST_DATABASE_URL (env.ts refuses if it equals DATABASE_URL).
const url = env.NODE_ENV === "test" ? env.TEST_DATABASE_URL! : env.DATABASE_URL;

const globalForDb = globalThis as unknown as { vgSql?: postgres.Sql };

export const sql = globalForDb.vgSql ?? postgres(url, { max: 10, onnotice: () => {} });
// Reuse one pool across hot reloads in development only.
if (env.NODE_ENV === "development") globalForDb.vgSql = sql;

export const db = drizzle(sql, { schema });
export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbOrTx = Db | Tx;
