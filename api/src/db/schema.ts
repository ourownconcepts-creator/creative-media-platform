import {
  bigint,
  boolean,
  char,
  check,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  integer,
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
  authSubject: text("auth_subject").notNull().unique(),
  emailNormalized: text("email_normalized").notNull().unique(),
  displayName: text("display_name").notNull(),
  accountStatus: accountStatus("account_status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => ({
  emailLowercase: check("users_email_lowercase", sql`${table.emailNormalized} = lower(${table.emailNormalized})`),
  displayNameNonempty: check("users_display_name_nonempty", sql`length(trim(${table.displayName})) > 0`),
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
}, (table) => ({
  storageObjectUnique: uniqueIndex("media_assets_storage_object_uq").on(table.storageProvider, table.bucket, table.objectKey),
  ownerCreated: index("media_assets_owner_created_idx").on(table.ownerUserId, table.createdAt),
  sizePositive: check("media_assets_size_positive", sql`${table.sizeBytes} > 0`),
  durationNonnegative: check("media_assets_duration_nonnegative", sql`${table.durationMs} IS NULL OR ${table.durationMs} >= 0`),
  widthPositive: check("media_assets_width_positive", sql`${table.width} IS NULL OR ${table.width} > 0`),
  heightPositive: check("media_assets_height_positive", sql`${table.height} IS NULL OR ${table.height} > 0`),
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
}, (table) => ({
  handleCaseInsensitiveUnique: uniqueIndex("creator_profiles_handle_ci_uq").on(sql`lower(${table.handle})`),
  handleFormat: check("creator_handle_format", sql`${table.handle} ~ '^[A-Za-z0-9_]{3,30}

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
}, (table) => ({
  titleNonempty: check("content_title_nonempty", sql`length(trim(${table.title})) > 0`),
  publishedTimestamp: check("content_published_timestamp", sql`${table.status} <> 'published' OR ${table.publishedAt} IS NOT NULL`),
  creatorCreated: index("content_items_creator_created_idx").on(table.creatorUserId, table.createdAt),
  publicFeed: index("content_items_public_feed_idx").on(table.publishedAt, table.id).where(sql`${table.status} = 'published' AND ${table.visibility} = 'public' AND ${table.deletedAt} IS NULL`),
}));

export const contentAssets = pgTable("content_assets", {
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  mediaAssetId: uuid("media_asset_id").notNull().references(() => mediaAssets.id, { onDelete: "restrict" }),
  role: contentAssetRole("role").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  itemAssetRoleUnique: uniqueIndex("content_assets_item_asset_role_uq").on(table.contentItemId, table.mediaAssetId, table.role),
  mediaAsset: index("content_assets_media_idx").on(table.mediaAssetId),
  sortOrderNonnegative: check("content_assets_sort_order_nonnegative", sql`${table.sortOrder} >= 0`),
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
}, (table) => ({ creatorIndex: index("collections_creator_idx").on(table.creatorUserId, table.createdAt), titleNonempty: check("collections_title_nonempty", sql`length(trim(${table.title})) > 0`) }));

export const collectionItems = pgTable("collection_items", {
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  collectionContentUnique: uniqueIndex("collection_items_collection_content_uq").on(table.collectionId, table.contentItemId),
  contentIndex: index("collection_items_content_idx").on(table.contentItemId),
  sortOrderNonnegative: check("collection_items_sort_order_nonnegative", sql`${table.sortOrder} >= 0`),
}));

export const follows = pgTable("follows", {
  followerUserId: uuid("follower_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creatorProfileId: uuid("creator_profile_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ followerCreatorUnique: uniqueIndex("follows_follower_creator_uq").on(table.followerUserId, table.creatorProfileId) }));

export const savedContent = pgTable("saved_content", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ userContentUnique: uniqueIndex("saved_content_user_content_uq").on(table.userId, table.contentItemId) }));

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
}, (table) => ({ moderationQueue: index("content_reports_queue_idx").on(table.status, table.createdAt) }));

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
}, (table) => ({ createdIndex: index("audit_events_created_idx").on(table.createdAt) }));
`),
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
}, (table) => [
  check("content_title_nonempty", sql`length(trim(${table.title})) > 0`),
  check("content_published_timestamp", sql`${table.status} <> 'published' OR ${table.publishedAt} IS NOT NULL`),
  index("content_items_creator_created_idx").on(table.creatorUserId, table.createdAt),
]);

export const contentAssets = pgTable("content_assets", {
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  mediaAssetId: uuid("media_asset_id").notNull().references(() => mediaAssets.id, { onDelete: "restrict" }),
  role: contentAssetRole("role").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("content_assets_item_asset_role_uq").on(table.contentItemId, table.mediaAssetId, table.role),
  index("content_assets_media_idx").on(table.mediaAssetId),
]);

export const collections = pgTable("collections", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorUserId: uuid("creator_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  title: text("title").notNull(),
  description: text("description"),
  visibility: contentVisibility("visibility").notNull().default("public"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [index("collections_creator_idx").on(table.creatorUserId, table.createdAt)]);

export const collectionItems = pgTable("collection_items", {
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("collection_items_collection_content_uq").on(table.collectionId, table.contentItemId),
  index("collection_items_content_idx").on(table.contentItemId),
]);

export const follows = pgTable("follows", {
  followerUserId: uuid("follower_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creatorProfileId: uuid("creator_profile_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("follows_follower_creator_uq").on(table.followerUserId, table.creatorProfileId)]);

export const savedContent = pgTable("saved_content", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  contentItemId: uuid("content_item_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("saved_content_user_content_uq").on(table.userId, table.contentItemId)]);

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
}, (table) => [index("content_reports_queue_idx").on(table.status, table.createdAt)]);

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
}, (table) => [index("audit_events_created_idx").on(table.createdAt)]);
