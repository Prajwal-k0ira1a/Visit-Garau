import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { unauthorized } from "@/lib/errors";
import { db } from "@/server/db/client";
import { users, type User } from "@/server/db/schema";
import { ACCESS_COOKIE } from "./cookies";
import { verifyAccessToken } from "./tokens";

/**
 * Access token from "Authorization: Bearer <token>" (mobile) or the vg_access cookie (web).
 * The token's tv claim must match the user's current token_version.
 */
export async function requireUser(request: NextRequest): Promise<{ user: User }> {
  let token: string | undefined;
  const header = request.headers.get("authorization");
  if (header) {
    const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
    if (!match) throw unauthorized("Invalid Authorization header", "invalid_token");
    token = match[1];
  } else {
    token = request.cookies.get(ACCESS_COOKIE)?.value || undefined;
  }
  if (!token) throw unauthorized("Authentication required", "unauthorized");

  const claims = await verifyAccessToken(token);
  const [user] = await db.select().from(users).where(eq(users.id, claims.userId));
  if (!user || user.tokenVersion !== claims.tokenVersion) {
    throw unauthorized("Invalid access token", "invalid_token");
  }
  return { user };
}
