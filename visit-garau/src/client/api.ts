"use client";

export type FieldErrors = Record<string, string[] | undefined>;

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly fields?: FieldErrors,
  ) {
    super(message);
  }
}

export type User = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
  avatarUrl: string | null;
  createdAt: string;
};

export type OrgKind =
  "estate_agency" | "government" | "private_company" | "ngo" | "education" | "health" | "other";
export type MemberRole = "owner" | "staff";

export type OrgSummary = {
  id: string;
  slug: string;
  nameEn: string;
  nameNe: string | null;
  kind: OrgKind;
  plan: "free" | "pro" | "enterprise";
  role: MemberRole;
};

export type Organization = OrgSummary & {
  phone: string | null;
  email: string | null;
  website: string | null;
  licenceVerifiedAt: string | null;
  createdAt: string;
};

export const ORG_KINDS: { value: OrgKind; label: string }[] = [
  { value: "estate_agency", label: "Estate agency" },
  { value: "government", label: "Government" },
  { value: "private_company", label: "Private company" },
  { value: "ngo", label: "NGO" },
  { value: "education", label: "Education" },
  { value: "health", label: "Health" },
  { value: "other", label: "Other" },
];
export const kindLabel = (kind: OrgKind) => ORG_KINDS.find((k) => k.value === kind)?.label ?? kind;

let refreshing: Promise<boolean> | null = null;

function refreshOnce() {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError("network_error", "Cannot reach the server. Check your connection.", 0);
  }
  const body = await res.json().catch(() => null);
  if (res.ok) return body?.data as T;

  const error = body?.error ?? { code: "unknown_error", message: "Something went wrong" };
  if (res.status === 401 && retry && (error.code === "token_expired" || error.code === "unauthorized")) {
    if (await refreshOnce()) return request<T>(path, init, false);
  }
  throw new ApiError(error.code, error.message, res.status, error.fields);
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  login: (email: string, password: string) =>
    post<{ user: User }>("/api/auth/login", { email, password, client: "web" }),
  register: (input: { email: string; password: string; displayName: string }) =>
    post<{ user: User }>("/api/auth/register", input),
  me: () => request<{ user: User; organizations: OrgSummary[] }>("/api/auth/me"),
  logout: () => post<{ ok: true }>("/api/auth/logout"),
  logoutAll: () => post<{ ok: true }>("/api/auth/logout-all"),
  createOrganization: (input: { name_en: string; name_ne?: string; kind: OrgKind; slug?: string }) =>
    post<{ organization: OrgSummary }>("/api/organizations", input),
  organization: (id: string) => request<{ organization: Organization }>(`/api/organizations/${id}`),
};
