import { ok, withHandler } from "@/lib/http";
import { parseBody } from "@/lib/validate";
import { requireUser } from "@/server/auth/require-user";
import {
  createOrganization,
  createOrganizationSchema,
  listOrganizationsForUser,
} from "@/server/services/org.service";

export const POST = withHandler(async (request) => {
  const { user } = await requireUser(request);
  const body = await parseBody(request, createOrganizationSchema);
  const organization = await createOrganization(user.id, body);
  return ok({ organization }, { status: 201 });
});

export const GET = withHandler(async (request) => {
  const { user } = await requireUser(request);
  return ok({ organizations: await listOrganizationsForUser(user.id) });
});
