import { NextResponse } from "next/server";
import { withHandler } from "@/lib/http";
import { parseBody } from "@/lib/validate";
import { clearAuthCookies, readRefreshCookie } from "@/server/auth/cookies";
import { refreshBodySchema } from "@/server/auth/schemas";
import { logout } from "@/server/services/auth.service";

export const POST = withHandler(async (request) => {
  const body = await parseBody(request, refreshBodySchema, { allowEmpty: true });
  const raw = body.refreshToken ?? readRefreshCookie(request);
  if (raw) await logout(raw);
  const response = NextResponse.json({ data: { ok: true } });
  if (!body.refreshToken) clearAuthCookies(response);
  return response;
});
