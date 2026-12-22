# Visit Garau – backend API

One Next.js 16 API (route handlers in `src/app/api`) for **two clients**:

- the Next.js website (browser) – tokens in **httpOnly cookies**
- the Expo React Native app – tokens in the **JSON body**, sent back as `Authorization: Bearer …`

Stack: Next.js 16 (App Router, TypeScript strict) · PostgreSQL · Drizzle ORM + drizzle-kit · zod · jose (HS256 JWT) · Node crypto (scrypt) · Vitest · ESLint + Prettier · pnpm.

## 1. Setup

```bash
pnpm install
```

Create `.env` in this folder (copy `.env.example`). It is git-ignored. Never commit it.

```env
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/visit-garau          # development
TEST_DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/visit-garau-test # tests (a different DB)
JWT_ACCESS_SECRET=<32+ random characters>
ALLOWED_ORIGINS=http://localhost:3000
```

Make a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`

Create both databases yourself (e.g. in DBeaver). The project never creates, drops or renames databases.
Tests refuse to run if `TEST_DATABASE_URL` is missing or equals `DATABASE_URL`.

## 2. Commands

| Command | What it does |
| --- | --- |
| `pnpm db:migrate` | apply migrations to `DATABASE_URL` |
| `pnpm db:migrate:test` | apply migrations to `TEST_DATABASE_URL` |
| `pnpm db:seed` | seed `DATABASE_URL` (safe to run twice) |
| `pnpm dev` | dev server on `0.0.0.0:3000` (reachable from your phone) |
| `pnpm test` | Vitest on `TEST_DATABASE_URL` only (migrates it first, cleans tables before each test) |
| `pnpm lint` / `pnpm typecheck` | ESLint / `next typegen` + `tsc --noEmit` |
| `pnpm db:generate` | make a new migration after you change `schema.ts` (never use `drizzle-kit push`) |
| `pnpm format` | Prettier |

Seed users (password `Password123!`): `owner@visitgarau.test` (owner) and `staff@visitgarau.test` (staff) in organisation `demo-agency`, with one building `main-office`.

### Expo app: which URL?

`localhost` on the phone is the phone, not your PC. Use:

- a real phone on the same Wi-Fi: `http://<your PC's LAN IP>:3000` (e.g. `http://192.168.1.20:3000`; find it with `ipconfig`)
- Android emulator: `http://10.0.2.2:3000`
- iOS simulator: `http://localhost:3000`

## 3. Responses

- Success: `{ "data": … }`
- Error: `{ "error": { "code": "…", "message": "…" } }` with the right HTTP status. Validation errors (400 `validation_error`) also have `error.fields` with messages per field.
- Every response has an `x-request-id` header (the same id is in the server logs).

## 4. Auth model

- **Access token**: JWT, HS256, 15 min. Claims `sub` (user id), `tv` (token_version), `typ: "access"`, `iss: visitgarau`, `aud: visitgarau-api`.
- **Refresh token**: 32 random bytes (base64url), **not** a JWT. Only `sha256(token)` is stored. Web: 7 days, mobile: 30 days.
- **Rotation**: each refresh marks the old token used and issues a new one in the same family (one transaction with a row lock, so two parallel refreshes cannot both succeed).
- **Reuse detection**: if a used token is sent again, the whole family is revoked and the request gets 401.
- **logout-all** revokes all refresh tokens and increments `token_version`, so every old access token stops working at once.

### Cookies (web only)

| Cookie | Value | Flags |
| --- | --- | --- |
| `vg_access` | access token | httpOnly · SameSite=Lax · Secure in production · Path=/ · Max-Age 900 |
| `vg_refresh` | refresh token | httpOnly · SameSite=Strict · Secure in production · Path=/api/auth · Max-Age = its expiry |

The browser must send requests with `credentials: "include"`. CORS allows only origins in `ALLOWED_ORIGINS`. Requests without an `Origin` header (the native app) are not affected.

### Client flow (both clients)

1. Call the API. Web: cookies are sent automatically. Mobile: send `Authorization: Bearer <accessToken>`.
2. On `401` with `error.code === "token_expired"` (web: also `"unauthorized"`, because the browser deletes the expired `vg_access` cookie), call `POST /api/auth/refresh` **once** (web: empty body; mobile: `{ refreshToken }`), save the new tokens (mobile: in SecureStore), then retry the request once.
3. If the refresh fails (any 401), clear local tokens and send the user to the login screen.
4. Mobile: do not refresh twice in parallel with the same token – the second call counts as reuse and logs the user out. Share one in-flight refresh.

## 5. Endpoints

All bodies are JSON. "Auth" = access token from the `vg_access` cookie (web) or `Authorization: Bearer` (mobile).

| Method & path | Auth | Body | Success response |
| --- | --- | --- | --- |
| `GET /api/health` | – | – | `200 { data: { status: "ok", db: "ok" } }` (503 `db_unavailable` if the DB is down) |
| `POST /api/auth/register` | – | `{ email, password (min 8), displayName }` | `201 { data: { user } }` · 409 `email_taken` · 400 |
| `POST /api/auth/login` | – | `{ email, password, client?: "web" \| "mobile" }` (default `web`) | **web**: `200 { data: { user } }` + sets `vg_access`, `vg_refresh` · **mobile**: `200 { data: { user, accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt } }`, no cookies · 401 `invalid_credentials` (same for wrong email or password) |
| `POST /api/auth/refresh` | refresh token | **web**: no body (uses `vg_refresh` cookie) · **mobile**: `{ refreshToken }` | same as login for that client · 401 `invalid_refresh_token` |
| `POST /api/auth/logout` | refresh token | **web**: no body · **mobile**: `{ refreshToken }` | `200 { data: { ok: true } }`; revokes that token's whole family; web: clears both cookies |
| `POST /api/auth/logout-all` | Auth | – | `200 { data: { ok: true } }`; revokes all refresh tokens, increments token_version, clears cookies |
| `GET /api/auth/me` | Auth | – | `200 { data: { user, organizations: [{ id, slug, nameEn, nameNe, kind, plan, role }] } }` |
| `POST /api/organizations` | Auth | `{ name_en, name_ne?, kind, slug? }` | `201 { data: { organization: { …, role: "owner" } } }` · 409 `slug_taken` |
| `GET /api/organizations` | Auth | – | `200 { data: { organizations: [{ id, slug, nameEn, nameNe, kind, plan, role }] } }` |
| `GET /api/organizations/:orgId` | Auth + member | – | `200 { data: { organization: { …, role } } }` · **404 for non-members** (not 403) |

`user` = `{ id, email, displayName, role, avatarUrl, preferences, createdAt }` (never the password hash).
`kind` = `estate_agency | government | private_company | ngo | education | health | other`. `slug` (optional) = lowercase letters, numbers and hyphens, 3–60 chars; made from `name_en` if missing.

Common error codes: `unauthorized` (no token), `token_expired`, `invalid_token`, `invalid_refresh_token`, `forbidden` (403 wrong role), `not_found`, `validation_error`, `invalid_json`, `rate_limited` (429), `internal_error`.

**Rate limit**: login, register and refresh allow 10 requests per 15 minutes (login/register per IP + email, refresh per IP), then `429`. It is in memory (one server process). **Production with more than one instance needs a shared store** (e.g. Redis or a Postgres table).

## 6. Roles

An organisation member is `owner` or `staff`. Use `requireOrgRole(request, orgId, ["owner"])` in a route to allow only owners: it returns `{ user, membership }`, 404 for non-members and 403 for a wrong role. It is used in `GET /api/organizations/:orgId` now; adding it to every future org route comes later.

## 7. Folder layout

```
src/app/api/...          route handlers only (thin)
src/server/db/           schema.ts, client.ts, migrations/, seed.ts
src/server/services/     auth.service.ts, org.service.ts (business logic)
src/server/auth/         password.ts, tokens.ts, cookies.ts, require-user.ts, require-role.ts, schemas.ts
src/lib/                 env.ts, errors.ts, logger.ts, http.ts, validate.ts, rate-limit.ts, cors.ts
src/proxy.ts             CORS for /api/* (Next 16 "proxy", formerly middleware)
src/instrumentation.ts   validates env at start-up (fail fast)
tests/                   Vitest (route handlers called directly against TEST_DATABASE_URL)
```

## 8. Database tables

All ids are `uuid` (random) unless marked bigserial. `?` = nullable. FK actions in brackets. Visitor-facing text: `*_en` required, `*_ne` optional. Unique: `users.email`, `refresh_tokens.token_hash`, `organizations.slug`, `buildings(organization_id, slug)`, `listings(organization_id, slug)`.

Enums: user_role (user, admin) · client_kind (web, mobile) · organization_kind (see above) · organization_plan (free, pro, enterprise) · member_role (owner, staff) · target_kind (building, place, listing) · visibility (public, private) · listing_type (sale, rent) · listing_status (draft, pending_review, published, archived) · media_kind (image, panorama, model_3d, video) · inquiry_status (new, contacted, closed) · report_status (open, reviewing, resolved, dismissed) · payment_status (pending, completed, failed, refunded) · scan_job_state (queued, processing, done, failed).

- **audit_events**: id bigserial PK; organization_id? uuid → organizations (set null); actor_id? uuid → users (set null); entity_type text; entity_id text; action text; change? jsonb; occurred_at timestamptz default now()
- **buildings**: id uuid PK; organization_id uuid → organizations (cascade); slug text; name_en text; name_ne? text; description_en? text; description_ne? text; address_en? text; address_ne? text; latitude? double precision; longitude? double precision; cover_path? text; published_at? timestamptz; created_at timestamptz default now(); updated_at timestamptz default now()
- **lab_scan_jobs**: id uuid PK; workspace_key text; state scan_job_state default 'queued'; payload jsonb default '{}'::jsonb; created_at timestamptz default now(); updated_at timestamptz default now()
- **links**: id uuid PK; organization_id uuid → organizations (cascade); building_id? uuid → buildings (cascade); label_en text; label_ne? text; url text; position integer default 0; created_at timestamptz default now(); updated_at timestamptz default now()
- **listing_inquiries**: id uuid PK; listing_id uuid → listings (cascade); user_id? uuid → users (set null); name text; email text; phone? text; message text; status inquiry_status default 'new'; created_at timestamptz default now(); updated_at timestamptz default now()
- **listing_media**: id uuid PK; listing_id uuid → listings (cascade); kind media_kind; path text; caption_en? text; caption_ne? text; position integer default 0; created_at timestamptz default now(); updated_at timestamptz default now()
- **listings**: id uuid PK; organization_id uuid → organizations (cascade); building_id? uuid → buildings (set null); slug text; title_en text; title_ne? text; description_en? text; description_ne? text; listing_type listing_type; property_type? text; price_npr? bigint; area_sqft? numeric; bedrooms? smallint; bathrooms? smallint; address_en? text; address_ne? text; status listing_status default 'draft'; created_by_id? uuid → users (set null); approved_by_id? uuid → users (set null); approved_at? timestamptz; published_at? timestamptz; created_at timestamptz default now(); updated_at timestamptz default now()
- **notices**: id uuid PK; organization_id uuid → organizations (cascade); building_id? uuid → buildings (cascade); title_en text; title_ne? text; body_en text; body_ne? text; published_at? timestamptz; expires_at? timestamptz; created_by_id? uuid → users (set null); created_at timestamptz default now(); updated_at timestamptz default now()
- **organization_members**: organization_id uuid → organizations (cascade); user_id uuid → users (cascade); role member_role; public_phone? text; created_at timestamptz default now(); PK(organization_id+user_id)
- **organizations**: id uuid PK; slug text; name_en text; name_ne? text; kind organization_kind; phone? text; email? text; website? text; logo_path? text; licence_number? text; plan organization_plan default 'free'; licence_verified_at? timestamptz; suspended_at? timestamptz; suspended_reason? text; created_at timestamptz default now(); updated_at timestamptz default now()
- **payments**: id uuid PK; organization_id uuid → organizations (restrict); user_id? uuid → users (set null); amount_npr integer; currency text default 'NPR'; provider text; provider_ref? text; purpose text; status payment_status default 'pending'; metadata? jsonb; paid_at? timestamptz; created_at timestamptz default now(); updated_at timestamptz default now()
- **places**: id uuid PK; organization_id uuid → organizations (cascade); building_id uuid → buildings (cascade); name_en text; name_ne? text; description_en? text; description_ne? text; floor? smallint; panorama_path? text; model_path? text; position? jsonb; sort_order integer default 0; created_at timestamptz default now(); updated_at timestamptz default now()
- **refresh_tokens**: id uuid PK; user_id uuid → users (cascade); family_id uuid; token_hash text; client client_kind; user_agent? text; expires_at timestamptz; created_at timestamptz default now(); used_at? timestamptz; revoked_at? timestamptz; replaced_by_id? uuid → refresh_tokens (set null)
- **schedules**: id uuid PK; organization_id uuid → organizations (cascade); building_id? uuid → buildings (cascade); service_id? uuid → services (cascade); day_of_week smallint; opens_at time; closes_at time; note_en? text; note_ne? text; created_at timestamptz default now(); updated_at timestamptz default now()
- **service_requirements**: id uuid PK; service_id uuid → services (cascade); position integer; text_en text; text_ne? text; created_at timestamptz default now(); updated_at timestamptz default now()
- **service_steps**: id uuid PK; service_id uuid → services (cascade); place_id? uuid → places (set null); position integer; title_en text; title_ne? text; body_en? text; body_ne? text; created_at timestamptz default now(); updated_at timestamptz default now()
- **services**: id uuid PK; organization_id uuid → organizations (cascade); place_id? uuid → places (set null); name_en text; name_ne? text; description_en? text; description_ne? text; fee_npr? integer; duration_minutes? integer; is_active boolean default true; created_at timestamptz default now(); updated_at timestamptz default now()
- **users**: id uuid PK; email text; password_hash text; display_name text; role user_role default 'user'; avatar_url? text; preferences? jsonb; token_version integer default 0; created_at timestamptz default now(); updated_at timestamptz default now()
- **view_access**: target_kind target_kind; target_id uuid; visibility visibility default 'public'; pin_hash? text; password_hash? text; updated_by_id? uuid → users (set null); created_at timestamptz default now(); updated_at timestamptz default now(); PK(target_kind+target_id)
- **visit_events**: id bigserial PK; organization_id? uuid → organizations (cascade); target_kind target_kind; target_id uuid; event text; client? client_kind; occurred_at timestamptz default now()
- **visitor_reports**: id uuid PK; organization_id uuid → organizations (cascade); target_kind? target_kind; target_id? uuid; reporter_id? uuid → users (set null); reason text; message? text; status report_status default 'open'; resolved_by_id? uuid → users (set null); resolved_at? timestamptz; created_at timestamptz default now(); updated_at timestamptz default now()

`visit_events` has no user id on purpose (anonymous analytics). `view_access` stores only hashes of PINs/passwords.

## 9. CI

`.github/workflows/backend.yml` (repo root): pnpm install → lint → typecheck → migrate → test, using a throwaway Postgres service container that exists only during the CI job.

## 10. Web UI

Pages (all in `src/app`, client components that call the API with `credentials: "include"`):

| Page | What it shows |
| --- | --- |
| `/login`, `/register` | simple centred card with the animated yeti; signup logs in straight away |
| `/coming-soon` | **where users land after login for now** (full page, log out buttons) |
| `/dashboard` | Overview: getting-started checklist, organisation cards, organisation table with search and role filter, "360° coming soon" card |
| `/dashboard/organizations` | all your organisations |
| `/dashboard/organizations/new` | create an organisation (you become owner) |
| `/dashboard/organizations/:id` | details, your role, licence status |
| `/dashboard/profile` | your account, log out, log out of all devices |

- `src/client/api.ts` is the browser API client (one shared refresh at a time).
- Login state is a **Zustand** store: `src/client/auth-store.ts` (`load`, `login`, `register`, `logout`). `src/client/session.tsx` guards signed-in pages and sends signed-out visitors to `/login`.
- The `/dashboard` pages are built but not linked after login yet (login goes to `/coming-soon`). The dashboard fills the whole window.
- Brand intro: `src/components/landing/GalleryLoader.tsx` plays on every full page load; `src/app/loading.tsx` shows the same screen while a route loads.
- UI components are shadcn-style files in `src/components/ui` (Tailwind v4 + `class-variance-authority`). Colours are in `src/app/globals.css` (`ink`, `canvas`, `brand`, pastel `sky`/`lavender`/`mint`/`cream`/`peach`).
- Brand files are in `public/brand`: `wordmark-ink.png` / `wordmark-white.png` (ink on light, white on dark), `mark-ink.png` (the tower "I"), and ten mascot poses. The mascot always floats gently (it stops if the user's system asks for reduced motion).
