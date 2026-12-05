# Technical Architecture v1.0

## Approach
Modular monolith for the application API, with independently scalable background media workers. Avoid premature microservices.

## Frontend
React 19, TypeScript, Vite, responsive mobile-first UI. Add PWA capabilities after routing and offline boundaries are defined.

## Data boundaries
- PostgreSQL: identities, metadata, permissions, collections, aggregates, moderation and financial records.
- S3-compatible object storage: originals, renditions, thumbnails and downloadable objects.
- Durable queue: media processing, scanning, notifications and aggregation.
- CDN: public and authorised media delivery.
- PostgreSQL-backed search initially.

## Core domains
Identity, Publishing, Media, Collections, Discovery, Engagement, Advertising, Finance, Moderation, Administration and Integrations.

## Media pipeline
1. Authenticated creator requests upload session.
2. API validates owner, type, size and quota.
3. Client uploads directly to storage using short-lived signed URL or multipart upload.
4. Completion endpoint verifies object, size and checksum.
5. Asset enters quarantine/processing.
6. Workers scan, extract metadata and generate renditions.
7. Safety and policy checks run.
8. Eligible content becomes publishable.
9. CDN serves permitted renditions; private content uses authorised or short-lived signed delivery.

## Security
Validate file signatures, not only MIME types. Never trust client-supplied owner IDs or permissions. Keep storage private by default. Use short-lived signed URLs, rate limits, malware scanning, audit logs and server-side access checks. Never commit secrets.

## Events and monetisation
Raw engagement events are separate from qualified monetisation events. Deduplicate and detect invalid traffic. Reconcile advertising revenue before creator allocations. Use an immutable, auditable financial ledger.

## ArtistrySynk
Optional account linking with scoped APIs/OAuth. External identity mappings are separate. Disconnecting the integration must not affect the platform account.

## Environments and reliability
Isolated local, staging and production environments. Versioned migrations, secret management, monitoring, retryable idempotent jobs, dead-letter handling, backups and tested restores.
