# Data Model v1.0

This document defines the first relational model for the Creative Media Platform. It is intentionally framework- and provider-neutral. PostgreSQL is the target relational database.

## Design decisions
- UUID primary keys.
- UTC timestamps stored as timestamptz.
- User identity, creator profile and published content are separate concepts.
- A person can consume content without becoming a publisher; a user can publish any supported media type.
- Original media is stored outside the relational database. The database stores object keys and processing metadata, never binary media.
- Visibility, download permission and publication status are distinct controls.
- User-generated content begins private/unpublished and only becomes public after processing and policy checks.
- Soft deletion is used for user-facing records; financial and audit records are retained according to policy.
- Do not store raw card details, passwords in application tables, or public storage URLs.

## Entities

### users
Application identity record. Authentication credentials remain with the selected identity provider or securely managed auth subsystem.

Fields: id, email_normalized, display_name, account_status, created_at, updated_at, deleted_at.

### creator_profiles
One-to-one optional publisher profile attached to a user.

Fields: id, user_id, handle, bio, avatar_asset_id, country_code, created_at, updated_at.

Handle is case-insensitive unique. A creator profile is not a separate login identity.

### media_assets
Storage and processing record for an uploaded binary object.

Fields: id, owner_user_id, storage_provider, bucket, object_key, original_filename, declared_mime_type, detected_mime_type, size_bytes, checksum_sha256, media_family, processing_status, duration_ms, width, height, created_at, processed_at.

The combination of storage_provider, bucket and object_key is unique. Objects remain private until access is granted by the API/CDN layer.

### content_items
A published or draft work, with metadata independent of the underlying file.

Fields: id, creator_user_id, title, description, content_type, status, visibility, allow_download, language_code, published_at, created_at, updated_at, deleted_at.

content_type is audio, video, image or document. A content item may have multiple assets/derivatives.

### content_assets
Join table connecting content items to media assets.

Fields: content_item_id, media_asset_id, role, sort_order, created_at.

Roles include original, playback, preview, thumbnail, cover and downloadable.

### collections
Creator-owned groupings of content.

Fields: id, creator_user_id, title, description, visibility, created_at, updated_at, deleted_at.

### collection_items
Join table for collection membership and ordering.

Fields: collection_id, content_item_id, sort_order, added_at.

### follows
A user following a creator profile.

Fields: follower_user_id, creator_profile_id, created_at.

### saved_content
A user's private saved-content list.

Fields: user_id, content_item_id, created_at.

### content_reports
User-submitted reports requiring moderation review.

Fields: id, reporter_user_id, content_item_id, reason_code, details, status, reviewed_by_user_id, reviewed_at, created_at.

### moderation_actions
Append-only record of moderation decisions.

Fields: id, actor_user_id, subject_type, subject_id, action, reason, metadata_json, created_at.

### audit_events
Security and administrative audit trail.

Fields: id, actor_user_id, event_type, subject_type, subject_id, request_id, metadata_json, created_at.

## Core state machines

Media processing:
initiated → uploaded → quarantined → scanning → processing → ready
Failure states: rejected, failed. Retry transitions must be explicit and idempotent.

Content publication:
draft → processing → pending_review → published
Other states: rejected, suspended, archived, deleted.
A publication transition is allowed only when required assets are ready and applicable safety/policy checks pass.

Visibility:
public, unlisted, private.
Visibility is independent of publication status. An unlisted item must not be discoverable through public search.

## Integrity and access rules
- Creator ownership is checked on every write and permission change.
- Only ready media assets can be attached as publishable playback/download assets.
- Public delivery requires published status and public visibility.
- Unlisted delivery requires a valid direct reference and must not appear in public discovery.
- Private delivery requires an authenticated owner or explicitly authorised viewer.
- Download requires allow_download=true and a permitted visibility/access state.
- Deleting a content item must not silently delete a media asset shared by another item.
- Financial allocations must not be inferred from likes, views or play counts.

## Deferred entities
Advertising campaigns, ad impressions, revenue allocations, payouts, subscriptions, comments, messages and licensing contracts are intentionally excluded from this first migration. They require separate abuse, compliance and financial design.

## Migration policy
Use ordered, immutable migration files. Apply changes through a migration runner in staging first. Never edit an applied migration; create a follow-up migration instead.
