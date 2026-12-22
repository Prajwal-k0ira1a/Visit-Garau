import { ok, withHandler } from "@/lib/http";
import { requireOrgRole } from "@/server/auth/require-role";
import { getOrganization } from "@/server/services/org.service";

export const GET = withHandler<{ orgId: string }>(async (request, { params }) => {
  const { orgId } = await params;
  const { membership } = await requireOrgRole(request, orgId, ["owner", "staff"]);
  const organization = await getOrganization(orgId);
  return ok({ organization: { ...organization, role: membership.role } });
});
