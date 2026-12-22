import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { forbidden, notFound } from "@/lib/errors";
import { db } from "@/server/db/client";
import { organizationMembers, type MemberRole } from "@/server/db/schema";
import { requireUser } from "./require-user";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The current user must be a member of the organisation with one of the allowed roles.
 * Non-members get 404 (the organisation's existence is not revealed); wrong role gets 403.
 */
export async function requireOrgRole(
  request: NextRequest,
  orgId: string,
  allowedRoles: readonly MemberRole[],
) {
  const { user } = await requireUser(request);
  if (!UUID_RE.test(orgId)) throw notFound("Organization not found");
  const [membership] = await db
    .select()
    .from(organizationMembers)
    .where(and(eq(organizationMembers.organizationId, orgId), eq(organizationMembers.userId, user.id)));
  if (!membership) throw notFound("Organization not found");
  if (!allowedRoles.includes(membership.role)) throw forbidden();
  return { user, membership };
}
