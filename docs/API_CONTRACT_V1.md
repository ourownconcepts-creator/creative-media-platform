# API Contract v1.0

Framework-neutral REST contract proposal. All endpoints require HTTPS in deployed environments. Authentication and authorisation are enforced server-side.

## Conventions
- Prefix: /api/v1
- JSON request/response bodies unless uploading directly to object storage.
- UUID identifiers.
- UTC ISO-8601 timestamps.
- Cursor pagination for feeds and search.
- Consistent errors: { "error": { "code": "machine_code", "message": "Human-readable message", "request_id": "..." } }.
- Never trust owner IDs, visibility, roles or permissions supplied by a client.

## Identity
- GET /me — current authenticated user and optional creator profile.
- PATCH /me — update permitted account fields.
- PUT /me/creator-profile — create or update creator profile.
- GET /creators/{handle} — public creator profile.

## Upload lifecycle
- POST /uploads — request upload session; server validates quota, allowed media family and declared size/type.
- POST /uploads/{id}/complete — confirm upload; server verifies stored object, size and checksum.
- GET /uploads/{id} — read processing state for the owner.
- POST /uploads/{id}/retry — request a safe retry for retryable failures.

The API returns short-lived upload instructions. Storage credentials and permanent bucket access are never exposed.

## Content
- POST /content — create draft metadata.
- GET /content/{id} — read content if the caller is permitted.
- PATCH /content/{id} — update owned draft or permitted metadata.
- POST /content/{id}/publish — request publication after validation.
- POST /content/{id}/archive — archive owned content.
- DELETE /content/{id} — soft-delete owned content.

## Discovery
- GET /feed — public published content only.
- GET /search?q=&type=&cursor= — public discoverable content only.
- GET /creators/{handle}/content — creator's public published content.

## Collections and saves
- POST /collections
- PATCH /collections/{id}
- POST /collections/{id}/items
- DELETE /collections/{id}/items/{contentId}
- POST /saved-content/{contentId}
- DELETE /saved-content/{contentId}

## Moderation
- POST /reports — submit a report.
- GET /admin/reports — privileged moderation queue.
- POST /admin/reports/{id}/decision — record a moderation decision.

## Operational requirements
- Mutating requests support idempotency keys where retries could create duplicate resources or events.
- Apply per-user and per-IP rate limits to auth, uploads, search and reporting.
- Log request IDs and privileged actions.
- Do not return private storage object keys or provider credentials to public clients.
- API response schemas must be versioned and validated.
