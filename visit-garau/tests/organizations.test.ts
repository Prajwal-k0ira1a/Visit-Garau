import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { GET as orgGET } from "@/app/api/organizations/[orgId]/route";
import { GET as listGET, POST as createPOST } from "@/app/api/organizations/route";
import { GET as meGET } from "@/app/api/auth/me/route";
import { requireOrgRole } from "@/server/auth/require-role";
import { db } from "@/server/db/client";
import { auditEvents, organizationMembers } from "@/server/db/schema";
import { AppError } from "@/lib/errors";
import { ctx, loginMobile, registerUser, req } from "./helpers";

const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

async function createOrg(token: string, body: Record<string, unknown>) {
  return createPOST(req("POST", "/api/organizations", { headers: bearer(token), body }), ctx());
}

describe("organisations", () => {
  it("create: the creator becomes owner, an audit row is written, list returns it with role", async () => {
    const user = await registerUser("owner@example.com");
    const { access } = await loginMobile("owner@example.com");
    const res = await createOrg(access, {
      name_en: "Pokhara Homes Pvt. Ltd.",
      name_ne: "पोखरा होम्स",
      kind: "estate_agency",
    });
    expect(res.status).toBe(201);
    const org = (await res.json()).data.organization;
    expect(org.slug).toBe("pokhara-homes-pvt-ltd");
    expect(org.role).toBe("owner");

    const [member] = await db
      .select()
      .from(organizationMembers)
      .where(eq(organizationMembers.organizationId, org.id));
    expect(member).toMatchObject({ userId: user.id, role: "owner" });
    const audits = await db.select().from(auditEvents).where(eq(auditEvents.organizationId, org.id));
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ action: "create", entityType: "organization", actorId: user.id });

    const list = await listGET(req("GET", "/api/organizations", { headers: bearer(access) }), ctx());
    const orgs = (await list.json()).data.organizations;
    expect(orgs).toHaveLength(1);
    expect(orgs[0]).toMatchObject({ id: org.id, role: "owner" });

    const me = await meGET(req("GET", "/api/auth/me", { headers: bearer(access) }), ctx());
    expect((await me.json()).data.organizations[0]).toMatchObject({ id: org.id, role: "owner" });
  });

  it("returns 409 when the slug is taken", async () => {
    await registerUser("a@example.com");
    const { access } = await loginMobile("a@example.com");
    expect((await createOrg(access, { name_en: "Alpha", kind: "other", slug: "alpha-org" })).status).toBe(
      201,
    );
    const clash = await createOrg(access, { name_en: "Another", kind: "other", slug: "alpha-org" });
    expect(clash.status).toBe(409);
    expect((await clash.json()).error.code).toBe("slug_taken");
  });

  it("requires login and validates input", async () => {
    const anon = await createPOST(
      req("POST", "/api/organizations", { body: { name_en: "X", kind: "other" } }),
      ctx(),
    );
    expect(anon.status).toBe(401);
    await registerUser("v@example.com");
    const { access } = await loginMobile("v@example.com");
    const bad = await createOrg(access, { name_en: "Valid Name", kind: "spaceship" });
    expect(bad.status).toBe(400);
  });

  it("GET one: members see it; non-members get 404 (not 403)", async () => {
    await registerUser("own@example.com");
    await registerUser("stranger@example.com");
    const owner = await loginMobile("own@example.com");
    const stranger = await loginMobile("stranger@example.com");
    const org = (await (await createOrg(owner.access, { name_en: "Hidden Org", kind: "government" })).json())
      .data.organization;

    const asOwner = await orgGET(
      req("GET", `/api/organizations/${org.id}`, { headers: bearer(owner.access) }),
      ctx({ orgId: org.id }),
    );
    expect(asOwner.status).toBe(200);
    expect((await asOwner.json()).data.organization).toMatchObject({ id: org.id, role: "owner" });

    const asStranger = await orgGET(
      req("GET", `/api/organizations/${org.id}`, { headers: bearer(stranger.access) }),
      ctx({ orgId: org.id }),
    );
    expect(asStranger.status).toBe(404);

    const badId = await orgGET(
      req("GET", "/api/organizations/not-a-uuid", { headers: bearer(owner.access) }),
      ctx({ orgId: "not-a-uuid" }),
    );
    expect(badId.status).toBe(404);
  });

  it("requireOrgRole: staff passes a staff check but gets 403 on an owner-only check", async () => {
    await registerUser("boss@example.com");
    const staffUser = await registerUser("staff@example.com");
    const owner = await loginMobile("boss@example.com");
    const staff = await loginMobile("staff@example.com");
    const org = (
      await (await createOrg(owner.access, { name_en: "Team Org", kind: "private_company" })).json()
    ).data.organization;
    await db
      .insert(organizationMembers)
      .values({ organizationId: org.id, userId: staffUser.id, role: "staff" });

    const request = () => req("GET", `/api/organizations/${org.id}`, { headers: bearer(staff.access) });
    const ok = await requireOrgRole(request(), org.id, ["owner", "staff"]);
    expect(ok.membership.role).toBe("staff");

    const error = await requireOrgRole(request(), org.id, ["owner"]).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(403);
  });
});
