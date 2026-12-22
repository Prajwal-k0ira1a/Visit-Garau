/**
 * Development seed (DATABASE_URL only). Safe to run more than once.
 * Run: pnpm db:seed
 */
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file: use the real environment
}

async function main() {
  if (process.env.NODE_ENV === "test") throw new Error("The seed runs on DATABASE_URL only, not in tests.");
  const { and, eq } = await import("drizzle-orm");
  const { db, sql } = await import("./client");
  const { buildings, organizationMembers, organizations, users } = await import("./schema");
  const { hashPassword } = await import("../auth/password");

  const passwordHash = await hashPassword("Password123!");

  async function ensureUser(email: string, displayName: string) {
    await db
      .insert(users)
      .values({ email, displayName, passwordHash })
      .onConflictDoNothing({ target: users.email });
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  const owner = await ensureUser("owner@visitgarau.test", "Demo Owner");
  const staff = await ensureUser("staff@visitgarau.test", "Demo Staff");

  await db
    .insert(organizations)
    .values({ slug: "demo-agency", nameEn: "Demo Agency", nameNe: "डेमो एजेन्सी", kind: "estate_agency" })
    .onConflictDoNothing({ target: organizations.slug });
  const [org] = await db.select().from(organizations).where(eq(organizations.slug, "demo-agency"));

  await db
    .insert(organizationMembers)
    .values([
      { organizationId: org.id, userId: owner.id, role: "owner" },
      { organizationId: org.id, userId: staff.id, role: "staff" },
    ])
    .onConflictDoNothing();

  const existing = await db
    .select({ id: buildings.id })
    .from(buildings)
    .where(and(eq(buildings.organizationId, org.id), eq(buildings.slug, "main-office")));
  if (existing.length === 0) {
    await db.insert(buildings).values({
      organizationId: org.id,
      slug: "main-office",
      nameEn: "Main Office",
      nameNe: "मुख्य कार्यालय",
      addressEn: "Pokhara, Nepal",
    });
  }

  console.log("Seed complete: 2 users, 1 organisation (demo-agency), 1 building.");
  await sql.end();
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error instanceof Error ? error.message : "unknown error");
  process.exit(1);
});
