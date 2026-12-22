import { z } from "zod";

/**
 * Environment variables, validated once at start-up.
 * Error messages name the bad keys only. They never show the values.
 */
const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1),
    TEST_DATABASE_URL: z.string().min(1).optional(),
    JWT_ACCESS_SECRET: z.string().min(32),
    ALLOWED_ORIGINS: z
      .string()
      .default("")
      .transform((value) =>
        value
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    ACCESS_TOKEN_TTL: z
      .string()
      .regex(/^\d+[smhd]$/, "use a number and s, m, h or d, e.g. 15m")
      .default("15m"),
    REFRESH_TTL_WEB_DAYS: z.coerce.number().int().positive().default(7),
    REFRESH_TTL_MOBILE_DAYS: z.coerce.number().int().positive().default(30),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV !== "test") return;
    if (!value.TEST_DATABASE_URL) {
      ctx.addIssue({ code: "custom", path: ["TEST_DATABASE_URL"], message: "required when NODE_ENV=test" });
    } else if (value.TEST_DATABASE_URL === value.DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["TEST_DATABASE_URL"],
        message: "must not equal DATABASE_URL (refusing to run tests on the development database)",
      });
    }
  });

export type Env = z.infer<typeof schema>;

function loadEnv(): Env {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration. ${problems}`);
  }
  return result.data;
}

export const env = loadEnv();

/** Converts "15m", "30s", "2h" or "7d" to seconds. */
export function durationToSeconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) throw new Error("Invalid duration");
  const amount = Number(match[1]);
  const unit = { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as "s" | "m" | "h" | "d"];
  return amount * unit;
}
