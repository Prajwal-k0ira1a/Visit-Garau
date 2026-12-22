import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------- helpers
const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const tz = (name: string) => timestamp(name, { withTimezone: true });

// ---------------------------------------------------------------- enums
export const userRole = pgEnum("user_role", ["user", "admin"]);
export const clientKind = pgEnum("client_kind", ["web", "mobile"]);
export const organizationKind = pgEnum("organization_kind", [
  "estate_agency",
  "government",
  "private_company",
  "ngo",
  "education",
  "health",
  "other",
]);
export const organizationPlan = pgEnum("organization_plan", ["free", "pro", "enterprise"]);
export const memberRole = pgEnum("member_role", ["owner", "staff"]);
export const targetKind = pgEnum("target_kind", ["building", "place", "listing"]);
export const visibility = pgEnum("visibility", ["public", "private"]);
export const listingType = pgEnum("listing_type", ["sale", "rent"]);
export const listingStatus = pgEnum("listing_status", ["draft", "pending_review", "published", "archived"]);
export const mediaKind = pgEnum("media_kind", ["image", "panorama", "model_3d", "video"]);
export const inquiryStatus = pgEnum("inquiry_status", ["new", "contacted", "closed"]);
export const reportStatus = pgEnum("report_status", ["open", "reviewing", "resolved", "dismissed"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "completed", "failed", "refunded"]);
export const scanJobState = pgEnum("scan_job_state", ["queued", "processing", "done", "failed"]);

// ---------------------------------------------------------------- auth
export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  role: userRole("role").notNull().default("user"),
  avatarUrl: text("avatar_url"),
  preferences: jsonb("preferences"),
  tokenVersion: integer("token_version").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    familyId: uuid("family_id").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    client: clientKind("client").notNull(),
    userAgent: text("user_agent"),
    expiresAt: tz("expires_at").notNull(),
    createdAt: createdAt(),
    usedAt: tz("used_at"),
    revokedAt: tz("revoked_at"),
    replacedById: uuid("replaced_by_id").references((): AnyPgColumn => refreshTokens.id, {
      onDelete: "set null",
    }),
  },
  (t) => [index("refresh_tokens_family_idx").on(t.familyId), index("refresh_tokens_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------- organisations
export const organizations = pgTable("organizations", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameNe: text("name_ne"),
  kind: organizationKind("kind").notNull(),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  logoPath: text("logo_path"),
  licenceNumber: text("licence_number"),
  plan: organizationPlan("plan").notNull().default("free"),
  licenceVerifiedAt: tz("licence_verified_at"),
  suspendedAt: tz("suspended_at"),
  suspendedReason: text("suspended_reason"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const organizationMembers = pgTable(
  "organization_members",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull(),
    publicPhone: text("public_phone"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.userId] }), index("org_members_user_idx").on(t.userId)],
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "set null" }),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    change: jsonb("change"),
    occurredAt: tz("occurred_at").notNull().defaultNow(),
  },
  (t) => [index("audit_events_org_idx").on(t.organizationId, t.occurredAt)],
);

// ---------------------------------------------------------------- platform: buildings and places
export const buildings = pgTable(
  "buildings",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameNe: text("name_ne"),
    descriptionEn: text("description_en"),
    descriptionNe: text("description_ne"),
    addressEn: text("address_en"),
    addressNe: text("address_ne"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    coverPath: text("cover_path"),
    publishedAt: tz("published_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("buildings_org_slug_uq").on(t.organizationId, t.slug)],
);

export const places = pgTable(
  "places",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    buildingId: uuid("building_id")
      .notNull()
      .references(() => buildings.id, { onDelete: "cascade" }),
    nameEn: text("name_en").notNull(),
    nameNe: text("name_ne"),
    descriptionEn: text("description_en"),
    descriptionNe: text("description_ne"),
    floor: smallint("floor"),
    panoramaPath: text("panorama_path"),
    modelPath: text("model_path"),
    position: jsonb("position"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("places_building_idx").on(t.buildingId)],
);

// ---------------------------------------------------------------- platform: services (institutions)
export const services = pgTable(
  "services",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    placeId: uuid("place_id").references(() => places.id, { onDelete: "set null" }),
    nameEn: text("name_en").notNull(),
    nameNe: text("name_ne"),
    descriptionEn: text("description_en"),
    descriptionNe: text("description_ne"),
    feeNpr: integer("fee_npr"),
    durationMinutes: integer("duration_minutes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("services_org_idx").on(t.organizationId)],
);

export const serviceSteps = pgTable(
  "service_steps",
  {
    id: id(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    placeId: uuid("place_id").references(() => places.id, { onDelete: "set null" }),
    position: integer("position").notNull(),
    titleEn: text("title_en").notNull(),
    titleNe: text("title_ne"),
    bodyEn: text("body_en"),
    bodyNe: text("body_ne"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("service_steps_service_idx").on(t.serviceId, t.position)],
);

export const serviceRequirements = pgTable(
  "service_requirements",
  {
    id: id(),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    textEn: text("text_en").notNull(),
    textNe: text("text_ne"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("service_requirements_service_idx").on(t.serviceId, t.position)],
);

export const schedules = pgTable(
  "schedules",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    buildingId: uuid("building_id").references(() => buildings.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id").references(() => services.id, { onDelete: "cascade" }),
    dayOfWeek: smallint("day_of_week").notNull(), // 0 = Sunday … 6 = Saturday
    opensAt: time("opens_at").notNull(),
    closesAt: time("closes_at").notNull(),
    noteEn: text("note_en"),
    noteNe: text("note_ne"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("schedules_org_idx").on(t.organizationId)],
);

export const notices = pgTable(
  "notices",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    buildingId: uuid("building_id").references(() => buildings.id, { onDelete: "cascade" }),
    titleEn: text("title_en").notNull(),
    titleNe: text("title_ne"),
    bodyEn: text("body_en").notNull(),
    bodyNe: text("body_ne"),
    publishedAt: tz("published_at"),
    expiresAt: tz("expires_at"),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("notices_org_idx").on(t.organizationId)],
);

// ---------------------------------------------------------------- platform: listings (estate agencies)
export const listings = pgTable(
  "listings",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    buildingId: uuid("building_id").references(() => buildings.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    titleEn: text("title_en").notNull(),
    titleNe: text("title_ne"),
    descriptionEn: text("description_en"),
    descriptionNe: text("description_ne"),
    listingType: listingType("listing_type").notNull(),
    propertyType: text("property_type"),
    priceNpr: bigint("price_npr", { mode: "number" }),
    areaSqft: numeric("area_sqft"),
    bedrooms: smallint("bedrooms"),
    bathrooms: smallint("bathrooms"),
    addressEn: text("address_en"),
    addressNe: text("address_ne"),
    status: listingStatus("status").notNull().default("draft"),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    approvedById: uuid("approved_by_id").references(() => users.id, { onDelete: "set null" }),
    approvedAt: tz("approved_at"),
    publishedAt: tz("published_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("listings_org_slug_uq").on(t.organizationId, t.slug),
    index("listings_status_idx").on(t.status),
  ],
);

export const listingMedia = pgTable(
  "listing_media",
  {
    id: id(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    kind: mediaKind("kind").notNull(),
    path: text("path").notNull(),
    captionEn: text("caption_en"),
    captionNe: text("caption_ne"),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("listing_media_listing_idx").on(t.listingId, t.position)],
);

export const listingInquiries = pgTable(
  "listing_inquiries",
  {
    id: id(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    message: text("message").notNull(),
    status: inquiryStatus("status").notNull().default("new"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("listing_inquiries_listing_idx").on(t.listingId)],
);

// ---------------------------------------------------------------- platform: other
export const links = pgTable(
  "links",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    buildingId: uuid("building_id").references(() => buildings.id, { onDelete: "cascade" }),
    labelEn: text("label_en").notNull(),
    labelNe: text("label_ne"),
    url: text("url").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("links_org_idx").on(t.organizationId)],
);

export const visitorReports = pgTable(
  "visitor_reports",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    targetKind: targetKind("target_kind"),
    targetId: uuid("target_id"),
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    message: text("message"),
    status: reportStatus("status").notNull().default("open"),
    resolvedById: uuid("resolved_by_id").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: tz("resolved_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("visitor_reports_org_idx").on(t.organizationId, t.status)],
);

/** Anonymous analytics. Deliberately has NO user id. */
export const visitEvents = pgTable(
  "visit_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
    targetKind: targetKind("target_kind").notNull(),
    targetId: uuid("target_id").notNull(),
    event: text("event").notNull(),
    client: clientKind("client"),
    occurredAt: tz("occurred_at").notNull().defaultNow(),
  },
  (t) => [index("visit_events_target_idx").on(t.targetKind, t.targetId, t.occurredAt)],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    amountNpr: integer("amount_npr").notNull(),
    currency: text("currency").notNull().default("NPR"),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref"),
    purpose: text("purpose").notNull(),
    status: paymentStatus("status").notNull().default("pending"),
    metadata: jsonb("metadata"),
    paidAt: tz("paid_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("payments_org_idx").on(t.organizationId)],
);

/** Public or private access to a 360°/3D view. Private views use a PIN or password (hashed). */
export const viewAccess = pgTable(
  "view_access",
  {
    targetKind: targetKind("target_kind").notNull(),
    targetId: uuid("target_id").notNull(),
    visibility: visibility("visibility").notNull().default("public"),
    pinHash: text("pin_hash"),
    passwordHash: text("password_hash"),
    updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.targetKind, t.targetId] })],
);

export const labScanJobs = pgTable(
  "lab_scan_jobs",
  {
    id: id(),
    workspaceKey: text("workspace_key").notNull(),
    state: scanJobState("state").notNull().default("queued"),
    payload: jsonb("payload")
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("lab_scan_jobs_workspace_idx").on(t.workspaceKey)],
);

export type User = typeof users.$inferSelect;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type MemberRole = (typeof memberRole.enumValues)[number];
export type ClientKind = (typeof clientKind.enumValues)[number];
