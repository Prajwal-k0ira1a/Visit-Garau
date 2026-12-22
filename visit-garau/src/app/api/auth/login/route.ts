import { clientIp, rateLimit } from "@/lib/rate-limit";
import { withHandler } from "@/lib/http";
import { parseBody } from "@/lib/validate";
import { sessionResponse } from "@/server/auth/cookies";
import { loginSchema } from "@/server/auth/schemas";
import { createSession, login, publicUser } from "@/server/services/auth.service";

export const POST = withHandler(async (request) => {
  const body = await parseBody(request, loginSchema);
  rateLimit(`login:${clientIp(request)}:${body.email}`);
  const user = await login(body.email, body.password);
  const { access, refresh } = await createSession(user, body.client, request.headers.get("user-agent"));
  return sessionResponse(publicUser(user), access, refresh, body.client);
});
