import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import type { ClientKind } from "@/server/db/schema";
import type { AccessToken, IssuedRefreshToken } from "./tokens";

export const ACCESS_COOKIE = "vg_access";
export const REFRESH_COOKIE = "vg_refresh";
const REFRESH_PATH = "/api/auth";

const secondsUntil = (date: Date) => Math.max(0, Math.ceil((date.getTime() - Date.now()) / 1000));

export function setAuthCookies(response: NextResponse, access: AccessToken, refresh: IssuedRefreshToken) {
  const secure = env.NODE_ENV === "production";
  response.cookies.set(ACCESS_COOKIE, access.token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: secondsUntil(access.expiresAt),
  });
  response.cookies.set(REFRESH_COOKIE, refresh.token, {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: REFRESH_PATH,
    maxAge: secondsUntil(refresh.expiresAt),
  });
}

export function clearAuthCookies(response: NextResponse) {
  const secure = env.NODE_ENV === "production";
  response.cookies.set(ACCESS_COOKIE, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: REFRESH_PATH,
    maxAge: 0,
  });
}

export const readRefreshCookie = (request: NextRequest) => request.cookies.get(REFRESH_COOKIE)?.value;

/**
 * Web: tokens go in httpOnly cookies, body has only the user.
 * Mobile: tokens go in the body, no cookies.
 */
export function sessionResponse<U>(
  user: U,
  access: AccessToken,
  refresh: IssuedRefreshToken,
  client: ClientKind,
  status = 200,
) {
  if (client === "mobile") {
    return NextResponse.json(
      {
        data: {
          user,
          accessToken: access.token,
          accessTokenExpiresAt: access.expiresAt.toISOString(),
          refreshToken: refresh.token,
          refreshTokenExpiresAt: refresh.expiresAt.toISOString(),
        },
      },
      { status },
    );
  }
  const response = NextResponse.json({ data: { user } }, { status });
  setAuthCookies(response, access, refresh);
  return response;
}
