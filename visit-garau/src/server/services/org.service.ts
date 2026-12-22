import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { conflict, notFound } from "@/lib/errors";
import { db } from "@/server/db/client";
import { auditEvents, organizationKind, organizationMembers, organizations } from "@/server/db/schema";
import { listMemberships } from "./auth.service";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createOrganizationSchema = z.object({
  name_en: z.string().trim().min(2).max(120),
  name_ne: z.string().trim().min(1).max(120).optional(),
  kind: z.enum(organizationKind.enumValues),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(60)
    .regex(SLUG_RE, "use lowercase letters, numbers and single hyphens")
    .optional(),
});
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export function slugify(name: string) {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug.length >= 3 ? slug : `org-${randomBytes(3).toString("hex")}`;
}

function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/** Creates the organisation, makes the creator its owner and writes an audit row, in one transaction. */
export async function createOrganization(userId: string, input: CreateOrganizationInput) {
  const slug = input.slug ?? slugify(input.name_en);
  try {
    return await db.transaction(async (tx) => {
      const [org] = await tx
        .insert(organizations)
        .values({ slug, nameEn: input.name_en, nameNe: input.name_ne ?? null, kind: input.kind })
        .returning();
      await tx.insert(organizationMembers).values({ organizationId: org.id, userId, role: "owner" });
      await tx.insert(auditEvents).values({
        organizationId: org.id,
        actorId: userId,
        entityType: "organization",
        entityId: org.id,
        action: "create",
        change: { slug: org.slug, nameEn: org.nameEn, kind: org.kind },
      });
      return { ...org, role: "owner" as const };
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw conflict("This slug is already taken", "slug_taken");
    throw error;
  }
}

export const listOrganizationsForUser = (userId: string) => listMemberships(userId);

export async function getOrganization(orgId: string) {
  const [org] = await db.select().from(organizations).where(eq(organizations.id, orgId));
  if (!org) throw notFound("Organization not found");
  return org;
}
