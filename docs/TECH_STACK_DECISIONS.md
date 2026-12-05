# Technical Stack Decisions

## Selected for the first backend increment
- Runtime: Node.js 22 LTS.
- API: Fastify 5 with TypeScript.
- Database: PostgreSQL.
- Query/schema layer: Drizzle ORM.
- Authentication: Better Auth 1.7.x with the official Drizzle adapter and database-backed sessions.
- Email delivery: Nodemailer over configurable SMTP.
- Request/environment validation: Zod.
- Media storage: S3-compatible private object storage (provider remains unselected).
- Processing: asynchronous worker/queue (provider and implementation deferred until upload pipeline).
- Frontend: existing React 19 + Vite app.

## Why this shape
Fastify provides a lean typed HTTP service, PostgreSQL is suitable for relational ownership and financial audit data, and Drizzle keeps schema and SQL close together. Better Auth provides a maintained authentication implementation while mapping directly to the platform's existing UUID-based users table. A modular monolith avoids premature service sprawl while allowing media workers to scale separately.

## Explicitly not selected yet
- Object-storage vendor: not selected. Keep the storage interface provider-neutral.
- Queue provider: not selected. Define job contracts before choosing infrastructure.
- CDN and media-transcoding provider: not selected.
- Social login provider: not selected; the initial auth increment is email/password only.

## Operational assumptions
- Separate local, staging and production environments.
- Server-only secrets; no credentials with a VITE_ prefix.
- Database access only from trusted server processes.
- No direct browser-to-database access.
- Production media objects private by default.
- Configure SMTP, sender-domain authentication and a high-entropy Better Auth secret before production launch.
