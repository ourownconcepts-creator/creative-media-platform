import {
  bigint, boolean, char, check, index, integer, jsonb, pgEnum, pgTable,
  primaryKey, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const accountStatus = pgEnum("account_status", ["active", "suspended", "closed"]);
export const mediaFamily = pgEnum("media_family", ["audio", "video", "image", "document"]);
export const mediaProcessingStatus = pgEnum("media_processing_status", ["initiated", "uploaded", "quarantined", "scanning", "processing", "ready", "rejected", "failed"]);
export const contentStatus = pgEnum("content_status", ["draft", "processing", "pending_review", "published", "rejected", "suspended", "archived", "deleted"]);
export const contentVisibility = pgEnum("content_visibility", ["public", "unlisted", "private"]);
export const contentAssetRole = pgEnum("content_asset_role", ["original", "playback", "preview", "thumbnail", "cover", "downloadable"]);
export const reportStatus = pgEnum("report_status", ["open", "in_review", "actioned", "dismissed"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  authSubject: text("auth_subject").unique(),
  emailNormalized: text("email_normalized").notNull().unique(),
  displayName: text("display_name").notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  accountStatus: accountStatus("account_status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => ({
  emailLowercase: check("users_email_lowercase", sql`${t.emailNormalized} = lower(${t.emailNormalized})`),
  displayNameNonempty: check("users_display_name_nonempty", sql`length(trim(${t.displayName})) > 0`),
}));

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerUserId: uuid("owner_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  storageProvider: text("storage_provider").notNull(),
  bucket: text("bucket").notNull(),
  objectKey: text("object_key").notNull(),
  originalFilename: text("original_filename").notNull(),
  declaredMimeType: text("declared_mime_type").notNull(),
  detectedMimeType: text("detected_mime_type"),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  checksumSha256: char("checksum_sha256", { length: 64 }),
  mediaFamily: mediaFamily("media_family").notNull(),
  processingStatus: mediaProcessingStatus("processing_status").notNull().default("initiated"),
  durationMs: bigint("duration_ms", { mode: "number" }),
  width: integer("width"),
  height: integer("height"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
}, (t) => ({
  storageObjectUnique: uniqueIndex("media_assets_storage_object_uq").on(t.storageProvider, t.bucket, t.objectKey),
  ownerCreated: index("media_assets_owner_created_idx").on(t.ownerUserId, t.createdAt),
  sizePositive: check("media_assets_size_positive", sql`${t.sizeBytes} > 0`),
  durationNonnegative: check("media_assets_duration_nonnegative", sql`${t.durationMs} IS NULL OR ${t.durationMs} >= 0`),
  widthPositive: check("media_assets_width_positive", sql`${t.width} IS NULL OR ${t.width} > 0`),
  heightPositive: check("media_assets_height_positive", sql`${t.height} IS NULL OR ${t.height} > 0`),
}));

export const creatorProfiles = pgTable("creator_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  handle: text("handle").notNull(),
  bio: text("bio"),
  avatarAssetId: uuid("avatar_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  countryCode: char("country_code", { length: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  handleCaseInsensitiveUnique: uniqueIndex("creator_profiles_handle_ci_uq").on(sql`lower(${t.handle})`),
  handleFormat: check("creator_handle_format", sql`${t.handle} ~ '^[A-Za-z0-9_]{3,30}$'`),
}));

export const contentItems = pgTable("content_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorUserId: uuid("creator_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  title: text("title").notNull(),
  description: text("description"),
  contentType: mediaFamily("content_type").notNull(),
  status: contentStatus("status").notNull().default("draft"),
  visibility: contentVisibility("visibility").notNull().default("private"),
  allowDownload: boolean("allow_download").notNull().default(false),
  languageCode: text("language_code"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => ({
  titleNonempty: check("content_title_nonempty", sql`length(trim(${t.title})) > 0`),
  publishedTimestamp: check("content_published_timestamp", sql`${t.status} <> 'published' OR ${t.publishedAt} IS NOT NULL`),
  creatorCreated: index("content_items_creator_created_idx").on(t.creatorUserId, t.createdAt),
  publicFeed: index("content_items_public_feed_idx").on(t.publishedAt, t.id).where(sql`${t.status} = 'published' AND ${t.visibility} = 'public' AND ${t.deletedAt} IS NULL`),
}));

export const contentAssets = pgTable("content_assets", {
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  mediaAssetId: uuid("media_asset_id").notNull().references(() => mediaAssets.id, { onDelete: "restrict" }),
  role: contentAssetRole("role").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.contentItemId, t.mediaAssetId, t.role] }),
  mediaAsset: index("content_assets_media_idx").on(t.mediaAssetId),
  sortOrderNonnegative: check("content_assets_sort_order_nonnegative", sql`${t.sortOrder} >= 0`),
}));

export const collections = pgTable("collections", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorUserId: uuid("creator_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  title: text("title").notNull(),
  description: text("description"),
  visibility: contentVisibility("visibility").notNull().default("public"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => ({
  creatorIndex: index("collections_creator_idx").on(t.creatorUserId, t.createdAt),
  titleNonempty: check("collections_title_nonempty", sql`length(trim(${t.title})) > 0`),
}));

export const collectionItems = pgTable("collection_items", {
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.collectionId, t.contentItemId] }),
  contentIndex: index("collection_items_content_idx").on(t.contentItemId),
  sortOrderNonnegative: check("collection_items_sort_order_nonnegative", sql`${t.sortOrder} >= 0`),
}));

export const follows = pgTable("follows", {
  followerUserId: uuid("follower_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creatorProfileId: uuid("creator_profile_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ pk: primaryKey({ columns: [t.followerUserId, t.creatorProfileId] }) }));

export const savedContent = pgTable("saved_content", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ pk: primaryKey({ columns: [t.userId, t.contentItemId] }) }));

export const contentReports = pgTable("content_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  reporterUserId: uuid("reporter_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  reasonCode: text("reason_code").notNull(),
  details: text("details"),
  status: reportStatus("status").notNull().default("open"),
  reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ moderationQueue: index("content_reports_queue_idx").on(t.status, t.createdAt) }));

export const moderationActions = pgTable("moderation_actions", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: uuid("actor_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  subjectType: text("subject_type").notNull(),
  subjectId: uuid("subject_id").notNull(),
  action: text("action").notNull(),
  reason: text("reason").notNull(),
  metadataJson: jsonb("metadata_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditEvents = pgTable("audit_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
  eventType: text("event_type").notNull(),
  subjectType: text("subject_type"),
  subjectId: uuid("subject_id"),
  requestId: text("request_id"),
  metadataJson: jsonb("metadata_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ createdIndex: index("audit_events_created_idx").on(t.createdAt) }));
