import { unauthorized } from "@/lib/errors";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { withHandler } from "@/lib/http";
import { parseBody } from "@/lib/validate";
import { readRefreshCookie, sessionResponse } from "@/server/auth/cookies";
import { refreshBodySchema } from "@/server/auth/schemas";
import { publicUser, refreshSession } from "@/server/services/auth.service";

export const POST = withHandler(async (request) => {
  const body = await parseBody(request, refreshBodySchema, { allowEmpty: true });
  const client = body.refreshToken ? "mobile" : "web";
  const raw = body.refreshToken ?? readRefreshCookie(request);
  if (!raw) throw unauthorized("Refresh token is missing", "invalid_refresh_token");
  rateLimit(`refresh:${clientIp(request)}`);
  const result = await refreshSession(raw, request.headers.get("user-agent"));
  return sessionResponse(publicUser(result.user), result.access, result.refresh, client);
});
