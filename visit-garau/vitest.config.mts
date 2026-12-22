import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests run ONLY against TEST_DATABASE_URL. They never touch DATABASE_URL.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file (e.g. CI): use the real environment
}
if (!process.env.TEST_DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL is missing. Add it to .env. Refusing to run tests.");
}
if (process.env.TEST_DATABASE_URL === process.env.DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL equals DATABASE_URL. Refusing to run tests.");
}

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false, // one shared test database
    testTimeout: 20_000,
    hookTimeout: 30_000,
    env: { NODE_ENV: "test" },
  },
});
