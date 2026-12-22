import { defineConfig } from "drizzle-kit";

// Development database (DATABASE_URL from .env).
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file (e.g. CI): use the real environment
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing. Add it to .env.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./src/server/db/migrations",
  dbCredentials: { url: process.env.DATABASE_URL },
  strict: true,
  verbose: false,
});
