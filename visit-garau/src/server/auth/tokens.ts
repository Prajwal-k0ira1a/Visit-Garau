import { createHash, randomBytes, randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, isNull } from "drizzle-orm";
import { durationToSeconds, env } from "@/lib/env";
import { unauthorized } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { db, type DbOrTx } from "@/server/db/client";
import { refreshTokens, users, type ClientKind, type User } from "@/server/db/schema";

const ISSUER = "visitgarau";
const AUDIENCE = "visitgarau-api";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const secret = () => new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export type AccessToken = { token: string; expiresAt: Date };
export type IssuedRefreshToken = { token: string; id: string; familyId: string; expiresAt: Date };

// ---------------------------------------------------------------- access token (JWT)
export async function signAccessToken(user: Pick<User, "id" | "tokenVersion">): Promise<AccessToken> {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + durationToSeconds(env.ACCESS_TOKEN_TTL);
  const token = await new SignJWT({ tv: user.tokenVersion, typ: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(secret());
  return { token, expiresAt: new Date(exp * 1000) };
}

export async function verifyAccessToken(token: string): Promise<{ userId: string; tokenVersion: number }> {
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    }));
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_JWT_EXPIRED") {
      throw unauthorized("Access token has expired", "token_expired");
    }
    throw unauthorized("Invalid access token", "invalid_token");
  }
  if (
    payload.typ !== "access" ||
    typeof payload.sub !== "string" ||
    !UUID_RE.test(payload.sub) ||
    typeof payload.tv !== "number"
  ) {
    throw unauthorized("Invalid access token", "invalid_token");
  }
  return { userId: payload.sub, tokenVersion: payload.tv };
}

// ---------------------------------------------------------------- refresh token (random, stored hashed)
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function refreshTtlDays(client: ClientKind) {
  return client === "mobile" ? env.REFRESH_TTL_MOBILE_DAYS : env.REFRESH_TTL_WEB_DAYS;
}

export async function issueRefreshToken(
  userId: string,
  client: ClientKind,
  familyId?: string,
  options: { userAgent?: string | null; tx?: DbOrTx } = {},
): Promise<IssuedRefreshToken> {
  const token = randomBytes(32).toString("base64url");
  const family = familyId ?? randomUUID();
  const expiresAt = new Date(Date.now() + refreshTtlDays(client) * 24 * 60 * 60 * 1000);
  const [row] = await (options.tx ?? db)
    .insert(refreshTokens)
    .values({
      userId,
      familyId: family,
      tokenHash: hashToken(token),
      client,
      userAgent: options.userAgent?.slice(0, 500) ?? null,
      expiresAt,
    })
    .returning({ id: refreshTokens.id });
  return { token, id: row.id, familyId: family, expiresAt };
}

const invalidRefresh = () => unauthorized("Refresh token is not valid", "invalid_refresh_token");

/**
 * Rotates a refresh token in one transaction with a row lock, so two parallel
 * refreshes with the same token cannot both succeed.
 * A token that was already used is "reuse": the whole family is revoked.
 */
export async function rotateRefreshToken(rawToken: string, options: { userAgent?: string | null } = {}) {
  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, hashToken(rawToken)))
      .for("update");
    if (!row || row.revokedAt) return { kind: "invalid" as const };

    const now = new Date();
    if (row.usedAt) {
      await tx
        .update(refreshTokens)
        .set({ revokedAt: now })
        .where(and(eq(refreshTokens.familyId, row.familyId), isNull(refreshTokens.revokedAt)));
      return { kind: "reuse" as const, userId: row.userId, familyId: row.familyId };
    }
    if (row.expiresAt <= now) return { kind: "invalid" as const };

    const [user] = await tx.select().from(users).where(eq(users.id, row.userId));
    if (!user) return { kind: "invalid" as const };

    const refresh = await issueRefreshToken(row.userId, row.client, row.familyId, {
      userAgent: options.userAgent,
      tx,
    });
    await tx
      .update(refreshTokens)
      .set({ usedAt: now, replacedById: refresh.id })
      .where(eq(refreshTokens.id, row.id));
    return { kind: "ok" as const, user, refresh, client: row.client };
  });

  if (result.kind === "reuse") {
    // The revoke above is committed; only now reject the request.
    logger.warn("refresh_token_reuse_detected", { userId: result.userId, familyId: result.familyId });
    throw invalidRefresh();
  }
  if (result.kind === "invalid") throw invalidRefresh();

  const access = await signAccessToken(result.user);
  return { user: result.user, access, refresh: result.refresh, client: result.client };
}

/** Revokes every token in the family of the given raw token. Unknown tokens are ignored. */
export async function revokeFamilyOf(rawToken: string) {
  const [row] = await db
    .select({ familyId: refreshTokens.familyId })
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hashToken(rawToken)));
  if (!row) return false;
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshTokens.familyId, row.familyId), isNull(refreshTokens.revokedAt)));
  return true;
}
