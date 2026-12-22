import { tooManyRequests } from "./errors";

/**
 * Simple in-memory fixed-window rate limit (per server process).
 * Production with more than one instance needs a shared store (e.g. Redis or Postgres).
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export const AUTH_LIMIT = 10;
export const AUTH_WINDOW_MS = 15 * 60 * 1000;

export function rateLimit(key: string, limit = AUTH_LIMIT, windowMs = AUTH_WINDOW_MS) {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) throw tooManyRequests();
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** For tests. */
export function resetRateLimits() {
  buckets.clear();
}
