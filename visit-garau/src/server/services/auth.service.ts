import { eq, sql } from "drizzle-orm";
import { conflict, unauthorized } from "@/lib/errors";
import { db } from "@/server/db/client";
import {
  organizationMembers,
  organizations,
  refreshTokens,
  users,
  type ClientKind,
  type User,
} from "@/server/db/schema";
import { getDummyHash, hashPassword, verifyPassword } from "@/server/auth/password";
import { issueRefreshToken, revokeFamilyOf, rotateRefreshToken, signAccessToken } from "@/server/auth/tokens";

/** The user as the API shows it. Never contains password_hash or token_version. */
export function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    avatarUrl: user.avatarUrl,
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}
export type PublicUser = ReturnType<typeof publicUser>;

function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function register(input: { email: string; password: string; displayName: string }) {
  const passwordHash = await hashPassword(input.password);
  try {
    const [user] = await db
      .insert(users)
      .values({ email: input.email, passwordHash, displayName: input.displayName })
      .returning();
    return user;
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict("An account with this email already exists", "email_taken");
    throw error;
  }
}

const invalidCredentials = () => unauthorized("Email or password is incorrect", "invalid_credentials");

export async function login(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    await verifyPassword(password, await getDummyHash()); // same work as a real check
    throw invalidCredentials();
  }
  if (!(await verifyPassword(password, user.passwordHash))) throw invalidCredentials();
  return user;
}

export async function createSession(user: User, client: ClientKind, userAgent?: string | null) {
  const access = await signAccessToken(user);
  const refresh = await issueRefreshToken(user.id, client, undefined, { userAgent });
  return { access, refresh };
}

export const refreshSession = (rawToken: string, userAgent?: string | null) =>
  rotateRefreshToken(rawToken, { userAgent });

export const logout = (rawToken: string) => revokeFamilyOf(rawToken);

/** Revokes all refresh tokens and makes every old access token invalid at once. */
export async function logoutAll(userId: string) {
  await db.transaction(async (tx) => {
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(sql`${refreshTokens.userId} = ${userId} and ${refreshTokens.revokedAt} is null`);
    await tx
      .update(users)
      .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
      .where(eq(users.id, userId));
  });
}

export async function listMemberships(userId: string) {
  return db
    .select({
      id: organizations.id,
      slug: organizations.slug,
      nameEn: organizations.nameEn,
      nameNe: organizations.nameNe,
      kind: organizations.kind,
      plan: organizations.plan,
      role: organizationMembers.role,
    })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizations.id, organizationMembers.organizationId))
    .where(eq(organizationMembers.userId, userId))
    .orderBy(organizations.nameEn);
}
