import { clientIp, rateLimit } from "@/lib/rate-limit";
import { ok, withHandler } from "@/lib/http";
import { parseBody } from "@/lib/validate";
import { registerSchema } from "@/server/auth/schemas";
import { publicUser, register } from "@/server/services/auth.service";

export const POST = withHandler(async (request) => {
  const body = await parseBody(request, registerSchema);
  rateLimit(`register:${clientIp(request)}:${body.email}`);
  const user = await register(body);
  return ok({ user: publicUser(user) }, { status: 201 });
});
