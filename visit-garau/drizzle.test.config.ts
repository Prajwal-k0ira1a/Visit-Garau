import { defineConfig } from "drizzle-kit";

// Test database (TEST_DATABASE_URL). Refuses to run against DATABASE_URL.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file (e.g. CI): use the real environment
}
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is missing. Add it to .env.");
if (url === process.env.DATABASE_URL) {
  throw new Error(
    "TEST_DATABASE_URL equals DATABASE_URL. Refusing to migrate the development database as test.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./src/server/db/migrations",
  dbCredentials: { url },
  strict: true,
  verbose: false,
});
