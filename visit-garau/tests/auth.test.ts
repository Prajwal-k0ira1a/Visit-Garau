import { eq } from "drizzle-orm";
import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutAllPOST } from "@/app/api/auth/logout-all/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { GET as meGET } from "@/app/api/auth/me/route";
import { POST as refreshPOST } from "@/app/api/auth/refresh/route";
import { POST as registerPOST } from "@/app/api/auth/register/route";
import { db } from "@/server/db/client";
import { refreshTokens, users } from "@/server/db/schema";
import { hashToken } from "@/server/auth/tokens";
import { PASSWORD, cookiesOf, ctx, loginMobile, loginWeb, registerUser, req } from "./helpers";

const tokenRow = async (raw: string) =>
  (
    await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, hashToken(raw)))
  )[0];

describe("register", () => {
  it("creates a user, lowercases the email and never returns the hash", async () => {
    const res = await registerPOST(
      req("POST", "/api/auth/register", {
        body: { email: "  Alice@Example.COM ", password: PASSWORD, displayName: "Alice" },
      }),
      ctx(),
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.user.email).toBe("alice@example.com");
    expect(JSON.stringify(body)).not.toMatch(/password|scrypt|tokenVersion/i);
    const [row] = await db.select().from(users).where(eq(users.email, "alice@example.com"));
    expect(row.passwordHash.startsWith("scrypt$")).toBe(true);
  });

  it("returns 409 for a duplicate email", async () => {
    await registerUser("dup@example.com");
    const res = await registerPOST(
      req("POST", "/api/auth/register", {
        body: { email: "DUP@example.com", password: PASSWORD, displayName: "X" },
      }),
      ctx(),
    );
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("email_taken");
  });

  it("returns 400 with field errors for bad input", async () => {
    const res = await registerPOST(
      req("POST", "/api/auth/register", {
        body: { email: "not-an-email", password: "short", displayName: "" },
      }),
      ctx(),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("validation_error");
    expect(Object.keys(body.error.fields)).toEqual(
      expect.arrayContaining(["email", "password", "displayName"]),
    );
  });

  it("returns 400 for a body that is not JSON", async () => {
    const res = await registerPOST(req("POST", "/api/auth/register", { body: "{not json" }), ctx());
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("invalid_json");
  });
});

describe("login", () => {
  it("web: sets both cookies with the right flags and returns only the user", async () => {
    await registerUser("web@example.com");
    const { res } = await loginWeb("web@example.com");
    const body = await res.json();
    expect(body.data.user.email).toBe("web@example.com");
    expect(body.data.accessToken).toBeUndefined();
    const cookies = cookiesOf(res);
    expect(cookies.vg_access.attrs).toContain("httponly");
    expect(cookies.vg_access.attrs).toContain("samesite=lax");
    expect(cookies.vg_access.attrs).toContain("path=/");
    expect(cookies.vg_access.attrs).toContain("max-age=900");
    expect(cookies.vg_refresh.attrs).toContain("httponly");
    expect(cookies.vg_refresh.attrs).toContain("samesite=strict");
    expect(cookies.vg_refresh.attrs).toContain("path=/api/auth");
  });

  it("mobile: returns tokens in the body and sets no cookies", async () => {
    await registerUser("mobile@example.com");
    const { res, data } = await loginMobile("mobile@example.com");
    expect(res.headers.getSetCookie()).toHaveLength(0);
    expect(typeof data.accessToken).toBe("string");
    expect(typeof data.refreshToken).toBe("string");
    expect(new Date(data.accessTokenExpiresAt).getTime()).toBeGreaterThan(Date.now());
    expect(new Date(data.refreshTokenExpiresAt).getTime()).toBeGreaterThan(Date.now() + 29 * 86400_000);
    const row = await tokenRow(data.refreshToken);
    expect(row.client).toBe("mobile");
    expect(row.tokenHash).not.toBe(data.refreshToken); // only the hash is stored
  });

  it("gives the same 401 for a wrong password and an unknown email", async () => {
    await registerUser("known@example.com");
    const wrongPassword = await loginPOST(
      req("POST", "/api/auth/login", { body: { email: "known@example.com", password: "WrongPass1!" } }),
      ctx(),
    );
    const unknownEmail = await loginPOST(
      req("POST", "/api/auth/login", { body: { email: "nobody@example.com", password: "WrongPass1!" } }),
      ctx(),
    );
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
  });
});

describe("/api/auth/me", () => {
  it("works with the access cookie (web)", async () => {
    await registerUser("me-web@example.com");
    const { access } = await loginWeb("me-web@example.com");
    const res = await meGET(req("GET", "/api/auth/me", { cookies: { vg_access: access } }), ctx());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.user.email).toBe("me-web@example.com");
    expect(body.data.organizations).toEqual([]);
  });

  it("works with a Bearer token (mobile)", async () => {
    await registerUser("me-mobile@example.com");
    const { access } = await loginMobile("me-mobile@example.com");
    const res = await meGET(
      req("GET", "/api/auth/me", { headers: { authorization: `Bearer ${access}` } }),
      ctx(),
    );
    expect(res.status).toBe(200);
  });

  it("returns 401 with no token", async () => {
    const res = await meGET(req("GET", "/api/auth/me"), ctx());
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("unauthorized");
  });

  it('returns 401 "token_expired" for an expired access token', async () => {
    const user = await registerUser("expired@example.com");
    const now = Math.floor(Date.now() / 1000);
    const expired = await new SignJWT({ tv: 0, typ: "access" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setIssuer("visitgarau")
      .setAudience("visitgarau-api")
      .setIssuedAt(now - 3600)
      .setExpirationTime(now - 60)
      .sign(new TextEncoder().encode(process.env.JWT_ACCESS_SECRET));
    const res = await meGET(
      req("GET", "/api/auth/me", { headers: { authorization: `Bearer ${expired}` } }),
      ctx(),
    );
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("token_expired");
  });

  it('returns 401 "invalid_token" for a tampered token', async () => {
    await registerUser("tamper@example.com");
    const { access } = await loginMobile("tamper@example.com");
    const tampered = access.slice(0, -2) + (access.endsWith("A") ? "BB" : "AA");
    const res = await meGET(
      req("GET", "/api/auth/me", { headers: { authorization: `Bearer ${tampered}` } }),
      ctx(),
    );
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("invalid_token");
  });
});

describe("refresh", () => {
  it("web: reads the cookie, sets new cookies and marks the old token used", async () => {
    await registerUser("rw@example.com");
    const { refresh } = await loginWeb("rw@example.com");
    const res = await refreshPOST(
      req("POST", "/api/auth/refresh", { cookies: { vg_refresh: refresh } }),
      ctx(),
    );
    expect(res.status).toBe(200);
    const cookies = cookiesOf(res);
    expect(cookies.vg_access.value).toBeTruthy();
    expect(cookies.vg_refresh.value).toBeTruthy();
    expect(cookies.vg_refresh.value).not.toBe(refresh);
    const old = await tokenRow(refresh);
    const next = await tokenRow(cookies.vg_refresh.value);
    expect(old.usedAt).not.toBeNull();
    expect(old.replacedById).toBe(next.id);
    expect(next.familyId).toBe(old.familyId);
  });

  it("mobile: reads the body and returns new tokens in the body", async () => {
    await registerUser("rm@example.com");
    const { refresh } = await loginMobile("rm@example.com");
    const res = await refreshPOST(
      req("POST", "/api/auth/refresh", { body: { refreshToken: refresh } }),
      ctx(),
    );
    expect(res.status).toBe(200);
    expect(res.headers.getSetCookie()).toHaveLength(0);
    const data = (await res.json()).data;
    expect(data.accessToken).toBeTruthy();
    expect(data.refreshToken).not.toBe(refresh);
    expect((await tokenRow(refresh)).usedAt).not.toBeNull();
  });

  it("reusing an old refresh token returns 401 and revokes the whole family", async () => {
    await registerUser("reuse@example.com");
    const { refresh: first } = await loginMobile("reuse@example.com");
    const r1 = await refreshPOST(req("POST", "/api/auth/refresh", { body: { refreshToken: first } }), ctx());
    const second = (await r1.json()).data.refreshToken as string;

    const reuse = await refreshPOST(
      req("POST", "/api/auth/refresh", { body: { refreshToken: first } }),
      ctx(),
    );
    expect(reuse.status).toBe(401);

    const family = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.familyId, (await tokenRow(first)).familyId));
    expect(family.length).toBe(2);
    expect(family.every((t) => t.revokedAt !== null)).toBe(true);

    const afterReuse = await refreshPOST(
      req("POST", "/api/auth/refresh", { body: { refreshToken: second } }),
      ctx(),
    );
    expect(afterReuse.status).toBe(401);
  });

  it("two parallel refreshes with the same token: only one succeeds", async () => {
    await registerUser("race@example.com");
    const { refresh } = await loginMobile("race@example.com");
    const results = await Promise.all([
      refreshPOST(req("POST", "/api/auth/refresh", { body: { refreshToken: refresh } }), ctx()),
      refreshPOST(req("POST", "/api/auth/refresh", { body: { refreshToken: refresh } }), ctx()),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  it("returns 401 with no token at all", async () => {
    const res = await refreshPOST(req("POST", "/api/auth/refresh"), ctx());
    expect(res.status).toBe(401);
  });
});

describe("logout", () => {
  it("mobile: revokes the family, then refresh returns 401", async () => {
    await registerUser("lo@example.com");
    const { refresh } = await loginMobile("lo@example.com");
    const res = await logoutPOST(req("POST", "/api/auth/logout", { body: { refreshToken: refresh } }), ctx());
    expect(res.status).toBe(200);
    expect((await tokenRow(refresh)).revokedAt).not.toBeNull();
    const after = await refreshPOST(
      req("POST", "/api/auth/refresh", { body: { refreshToken: refresh } }),
      ctx(),
    );
    expect(after.status).toBe(401);
  });

  it("web: clears both cookies and revokes the family", async () => {
    await registerUser("low@example.com");
    const { refresh } = await loginWeb("low@example.com");
    const res = await logoutPOST(
      req("POST", "/api/auth/logout", { cookies: { vg_refresh: refresh } }),
      ctx(),
    );
    const cookies = cookiesOf(res);
    expect(cookies.vg_access.value).toBe("");
    expect(cookies.vg_refresh.value).toBe("");
    expect(cookies.vg_refresh.attrs).toContain("path=/api/auth");
    const after = await refreshPOST(
      req("POST", "/api/auth/refresh", { cookies: { vg_refresh: refresh } }),
      ctx(),
    );
    expect(after.status).toBe(401);
  });

  it("logout-all: old access token stops working at once (token_version)", async () => {
    await registerUser("all@example.com");
    const { access, refresh } = await loginMobile("all@example.com");
    const res = await logoutAllPOST(
      req("POST", "/api/auth/logout-all", { headers: { authorization: `Bearer ${access}` } }),
      ctx(),
    );
    expect(res.status).toBe(200);
    const me = await meGET(
      req("GET", "/api/auth/me", { headers: { authorization: `Bearer ${access}` } }),
      ctx(),
    );
    expect(me.status).toBe(401);
    expect((await me.json()).error.code).toBe("invalid_token");
    const after = await refreshPOST(
      req("POST", "/api/auth/refresh", { body: { refreshToken: refresh } }),
      ctx(),
    );
    expect(after.status).toBe(401);
  });
});

describe("rate limit", () => {
  it("returns 429 after 10 login attempts for the same IP and email", async () => {
    const attempt = () =>
      loginPOST(
        req("POST", "/api/auth/login", {
          body: { email: "rl@example.com", password: "WrongPass1!" },
          ip: "10.9.9.9",
        }),
        ctx(),
      );
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.code).toBe("rate_limited");
  });
});
