import { NextResponse } from "next/server";
import { withHandler } from "@/lib/http";
import { clearAuthCookies } from "@/server/auth/cookies";
import { requireUser } from "@/server/auth/require-user";
import { logoutAll } from "@/server/services/auth.service";

export const POST = withHandler(async (request) => {
  const { user } = await requireUser(request);
  await logoutAll(user.id);
  const response = NextResponse.json({ data: { ok: true } });
  clearAuthCookies(response);
  return response;
});
