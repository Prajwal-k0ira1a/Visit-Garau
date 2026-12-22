import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { AppError } from "@/lib/errors";
import { ok, withHandler } from "@/lib/http";

export const GET = withHandler(async () => {
  await connection(); // always run at request time, never prerender
  try {
    await db.execute(sql`select 1`);
  } catch {
    throw new AppError("db_unavailable", "Database is not reachable", 503);
  }
  return ok({ status: "ok", db: "ok" });
});
