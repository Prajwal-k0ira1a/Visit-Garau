import { afterAll, beforeEach } from "vitest";
import { resetRateLimits } from "@/lib/rate-limit";
import { sql } from "@/server/db/client";

// Clean every table before each test (test database only, see vitest.config.ts).
beforeEach(async () => {
  const rows = await sql<{ tablename: string }[]>`
    select tablename from pg_tables where schemaname = 'public'`;
  if (rows.length) {
    const names = rows.map((r) => `"${r.tablename}"`).join(", ");
    await sql.unsafe(`truncate table ${names} restart identity cascade`);
  }
  resetRateLimits();
});

afterAll(async () => {
  await sql.end({ timeout: 5 });
});
