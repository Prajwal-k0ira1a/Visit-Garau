import { ok, withHandler } from "@/lib/http";
import { requireUser } from "@/server/auth/require-user";
import { listMemberships, publicUser } from "@/server/services/auth.service";

export const GET = withHandler(async (request) => {
  const { user } = await requireUser(request);
  const organizations = await listMemberships(user.id);
  return ok({ user: publicUser(user), organizations });
});
