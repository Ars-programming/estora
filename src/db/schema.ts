import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, pgEnum, pgSequence, pgTable, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const moment = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => moment("created_at").notNull().defaultNow();
const updatedAt = () => moment("updated_at").notNull().defaultNow().$onUpdate(() => new Date());

/* ---------- Login (the shape Better Auth expects) ---------- */

export const userRole = pgEnum("user_role", ["owner", "editor"]);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: userRole("role").notNull().default("editor"),
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  /** Set while someone has a password an owner made for them: they must choose their own before this time. */
  temporaryUntil: moment("temporary_until"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: moment("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: moment("access_token_expires_at"),
    refreshTokenExpiresAt: moment("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("account_provider_account_idx").on(t.providerId, t.accountId), index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: moment("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: moment("locked_until"),
  },
  (t) => [index("two_factor_user_id_idx").on(t.userId)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- Listings ---------- */

export const propertyType = pgEnum("property_type", ["apartment", "villa", "house", "penthouse"]);
export const listingStatus = pgEnum("listing_status", ["sale", "rent"]);
export const availability = pgEnum("availability", ["available", "under_offer", "sold", "rented"]);
export const publication = pgEnum("publication", ["draft", "published", "archived"]);

/** Numbers new listings. The 26 sample listings end at EST-1026. */
export const referenceSequence = pgSequence("property_reference_seq", { startWith: 1027 });

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique().default(sql`'EST-' || nextval('property_reference_seq')`),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    summary: text("summary").notNull(),
    city: text("city").notNull(),
    country: text("country").notNull(),
    address: text("address").notNull(),
    /** Whole US dollars: the sale price, or rent per month. */
    price: integer("price").notNull(),
    status: listingStatus("status").notNull(),
    type: propertyType("type").notNull(),
    availability: availability("availability").notNull().default("available"),
    publication: publication("publication").notNull().default("draft"),
    bedrooms: smallint("bedrooms").notNull(),
    bathrooms: smallint("bathrooms").notNull(),
    area: integer("area").notNull(),
    plotArea: integer("plot_area"),
    yearBuilt: smallint("year_built").notNull(),
    parking: smallint("parking").notNull().default(0),
    waterfront: boolean("waterfront").notNull().default(false),
    featured: boolean("featured").notNull().default(false),
    description: text("description").array().notNull(),
    features: text("features").array().notNull(),
    amenities: text("amenities").array().notNull(),
    listedOn: date("listed_on").notNull().defaultNow(),
    /** Goes up with every edit, so two people cannot silently overwrite each other. */
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("properties_publication_idx").on(t.publication, t.listedOn),
    check("properties_price_positive", sql`${t.price} > 0`),
    check("properties_counts_valid", sql`${t.bedrooms} >= 0 and ${t.bathrooms} >= 0 and ${t.parking} >= 0`),
    check("properties_area_positive", sql`${t.area} > 0 and (${t.plotArea} is null or ${t.plotArea} > 0)`),
    check("properties_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check("properties_availability_matches", sql`not (${t.status} = 'sale' and ${t.availability} = 'rented') and not (${t.status} = 'rent' and ${t.availability} = 'sold')`),
  ],
);

/** Addresses a listing used to have. They redirect to the current one. */
export const propertySlugs = pgTable(
  "property_slugs",
  {
    slug: text("slug").primaryKey(),
    propertyId: uuid("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [index("property_slugs_property_idx").on(t.propertyId)],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
    src: text("src").notNull(),
    alt: text("alt").notNull(),
    /** 0 is the cover. */
    position: integer("position").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("property_images_property_idx").on(t.propertyId, t.position), check("property_images_alt_present", sql`length(trim(${t.alt})) > 0`)],
);

/* ---------- Inquiries ---------- */

export const inquiryKind = pgEnum("inquiry_kind", ["contact", "property"]);
export const inquiryStatus = pgEnum("inquiry_status", ["new", "in_progress", "closed", "spam"]);

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Made in the visitor's browser, so a retried request is stored once. */
    submissionId: uuid("submission_id").notNull().unique(),
    kind: inquiryKind("kind").notNull(),
    status: inquiryStatus("status").notNull().default("new"),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    /** Kept even if the property is deleted. */
    propertyLabel: text("property_label"),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("inquiries_status_idx").on(t.status, t.createdAt), index("inquiries_property_idx").on(t.propertyId), index("inquiries_assigned_idx").on(t.assignedTo)],
);

export const inquiryNotes = pgTable(
  "inquiry_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    inquiryId: uuid("inquiry_id").notNull().references(() => inquiries.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("inquiry_notes_inquiry_idx").on(t.inquiryId, t.createdAt)],
);

/* ---------- Operations ---------- */

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    /** Never put customer details here: it outlives deleted inquiries. */
    action: text("action").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt)],
);

/** Counts public form submissions per visitor. Keys are hashed, never raw IP addresses. */
export const formLimits = pgTable("form_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: moment("reset_at").notNull(),
});
