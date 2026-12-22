import { NextRequest } from "next/server";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as registerPOST } from "@/app/api/auth/register/route";

type Options = {
  body?: unknown;
  cookies?: Record<string, string>;
  headers?: Record<string, string>;
  ip?: string;
};

export function req(method: string, path: string, options: Options = {}) {
  const headers = new Headers(options.headers);
  headers.set("x-forwarded-for", options.ip ?? "10.0.0.1");
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  }
  if (options.cookies) {
    headers.set(
      "cookie",
      Object.entries(options.cookies)
        .map(([k, v]) => `${k}=${v}`)
        .join("; "),
    );
  }
  return new NextRequest(new URL(path, "http://localhost"), { method, headers, body });
}

export const ctx = <P extends Record<string, string>>(params = {} as P) => ({
  params: Promise.resolve(params),
});

export type ParsedCookie = { value: string; attrs: string };

export function cookiesOf(response: Response): Record<string, ParsedCookie> {
  const out: Record<string, ParsedCookie> = {};
  for (const line of response.headers.getSetCookie()) {
    const [pair, ...rest] = line.split(";");
    const i = pair.indexOf("=");
    out[pair.slice(0, i).trim()] = { value: pair.slice(i + 1), attrs: rest.join(";").toLowerCase() };
  }
  return out;
}

export const PASSWORD = "Password123!";

export async function registerUser(email: string, displayName = "Test User") {
  const res = await registerPOST(
    req("POST", "/api/auth/register", { body: { email, password: PASSWORD, displayName } }),
    ctx(),
  );
  if (res.status !== 201) throw new Error(`register failed: ${res.status}`);
  return (await res.json()).data.user as { id: string; email: string };
}

export async function loginWeb(email: string) {
  const res = await loginPOST(req("POST", "/api/auth/login", { body: { email, password: PASSWORD } }), ctx());
  if (res.status !== 200) throw new Error(`login failed: ${res.status}`);
  const cookies = cookiesOf(res);
  return { res, access: cookies.vg_access.value, refresh: cookies.vg_refresh.value };
}

export async function loginMobile(email: string) {
  const res = await loginPOST(
    req("POST", "/api/auth/login", { body: { email, password: PASSWORD, client: "mobile" } }),
    ctx(),
  );
  if (res.status !== 200) throw new Error(`login failed: ${res.status}`);
  const data = (await res.json()).data;
  return { res, access: data.accessToken as string, refresh: data.refreshToken as string, data };
}
