-- 0001_initial_platform_schema.sql
-- PostgreSQL baseline. Apply through a migration runner; do not edit after deployment.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE account_status AS ENUM ('active', 'suspended', 'closed');
CREATE TYPE media_family AS ENUM ('audio', 'video', 'image', 'document');
CREATE TYPE media_processing_status AS ENUM ('initiated', 'uploaded', 'quarantined', 'scanning', 'processing', 'ready', 'rejected', 'failed');
CREATE TYPE content_status AS ENUM ('draft', 'processing', 'pending_review', 'published', 'rejected', 'suspended', 'archived', 'deleted');
CREATE TYPE content_visibility AS ENUM ('public', 'unlisted', 'private');
CREATE TYPE content_asset_role AS ENUM ('original', 'playback', 'preview', 'thumbnail', 'cover', 'downloadable');
CREATE TYPE report_status AS ENUM ('open', 'in_review', 'actioned', 'dismissed');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_subject text NOT NULL UNIQUE,
  email_normalized text NOT NULL UNIQUE,
  display_name text NOT NULL,
  account_status account_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT users_email_lowercase CHECK (email_normalized = lower(email_normalized)),
  CONSTRAINT users_display_name_nonempty CHECK (length(trim(display_name)) > 0)
);

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  storage_provider text NOT NULL,
  bucket text NOT NULL,
  object_key text NOT NULL,
  original_filename text NOT NULL,
  declared_mime_type text NOT NULL,
  detected_mime_type text,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  checksum_sha256 char(64),
  media_family media_family NOT NULL,
  processing_status media_processing_status NOT NULL DEFAULT 'initiated',
  duration_ms bigint CHECK (duration_ms IS NULL OR duration_ms >= 0),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (storage_provider, bucket, object_key)
);

CREATE TABLE creator_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  handle text NOT NULL,
  bio text,
  avatar_asset_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  country_code char(2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT creator_handle_format CHECK (handle ~ '^[A-Za-z0-9_]{3,30}$')
);
CREATE UNIQUE INDEX creator_profiles_handle_ci_uq ON creator_profiles (lower(handle));

CREATE TABLE content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text,
  content_type media_family NOT NULL,
  status content_status NOT NULL DEFAULT 'draft',
  visibility content_visibility NOT NULL DEFAULT 'private',
  allow_download boolean NOT NULL DEFAULT false,
  language_code text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT content_title_nonempty CHECK (length(trim(title)) > 0),
  CONSTRAINT content_published_timestamp CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE TABLE content_assets (
  content_item_id uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  media_asset_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
  role content_asset_role NOT NULL,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (content_item_id, media_asset_id, role)
);

CREATE TABLE collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text,
  visibility content_visibility NOT NULL DEFAULT 'public',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT collection_title_nonempty CHECK (length(trim(title)) > 0)
);

CREATE TABLE collection_items (
  collection_id uuid NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  content_item_id uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, content_item_id)
);

CREATE TABLE follows (
  follower_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creator_profile_id uuid NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_user_id, creator_profile_id)
);

CREATE TABLE saved_content (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_item_id uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, content_item_id)
);

CREATE TABLE content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  content_item_id uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  reason_code text NOT NULL,
  details text,
  status report_status NOT NULL DEFAULT 'open',
  reviewed_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE moderation_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  subject_type text NOT NULL,
  subject_id uuid NOT NULL,
  action text NOT NULL,
  reason text NOT NULL,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  subject_type text,
  subject_id uuid,
  request_id text,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX media_assets_owner_created_idx ON media_assets(owner_user_id, created_at DESC);
CREATE INDEX media_assets_processing_idx ON media_assets(processing_status, created_at) WHERE processing_status NOT IN ('ready', 'rejected');
CREATE INDEX content_items_creator_created_idx ON content_items(creator_user_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX content_items_public_feed_idx ON content_items(published_at DESC, id) WHERE status = 'published' AND visibility = 'public' AND deleted_at IS NULL;
CREATE INDEX content_items_public_type_idx ON content_items(content_type, published_at DESC) WHERE status = 'published' AND visibility = 'public' AND deleted_at IS NULL;
CREATE INDEX content_assets_media_idx ON content_assets(media_asset_id);
CREATE INDEX collections_creator_idx ON collections(creator_user_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX collection_items_content_idx ON collection_items(content_item_id);
CREATE INDEX follows_creator_idx ON follows(creator_profile_id, created_at DESC);
CREATE INDEX saved_content_user_idx ON saved_content(user_id, created_at DESC);
CREATE INDEX content_reports_queue_idx ON content_reports(status, created_at);
CREATE INDEX audit_events_subject_idx ON audit_events(subject_type, subject_id, created_at DESC);
CREATE INDEX audit_events_actor_idx ON audit_events(actor_user_id, created_at DESC);

-- Ownership, publication eligibility, storage visibility and permission checks
-- must be enforced in the trusted API/service layer. Do not expose direct
-- database access to untrusted clients until provider-specific RLS policies
-- have been implemented and tested.
