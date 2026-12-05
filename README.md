# Creative Media Platform

Universal creative publishing and distribution for audio, video, images and documents.

- Open to everyone; open publishing with automated safeguards and moderation.
- Creator-controlled visibility and downloads.
- Free public consumption supported by advertising.
- Creator rewards only from eligible, reconciled revenue.
- Independent identity and infrastructure with optional ArtistrySynk integration.
- Mobile-first and low-data-conscious experience.

## Current status
Frontend discovery prototype and backend foundation are in progress. Authentication is implemented with Better Auth on the backend; real uploads, media processing, streaming, advertising and payouts are not yet implemented.

## Local development
1. Install Node.js 22 LTS and PostgreSQL.
2. Copy `.env.example` to `.env`.
3. Set `DATABASE_URL` and generate `BETTER_AUTH_SECRET` using `openssl rand -base64 32`.
4. Configure SMTP values for email verification and password reset.
5. Run `npm install`.
6. Apply the ordered PostgreSQL migrations with `npm run db:migrate` (the database role must be allowed to create the `pgcrypto` extension if it is not already installed).
7. Start the frontend with `npm run dev` and the API with `npm run dev:api`.

## Authentication
Better Auth is mounted at `/api/auth/*`. It provides email/password sign-up and sign-in, database-backed sessions, email verification, password reset and sign-out. The authenticated profile endpoint is `GET /api/v1/me`. The frontend includes sign-up, sign-in, password-reset request and password-reset completion screens.

The Better Auth user model maps to the existing `users` table. Platform user IDs remain UUIDs and existing content ownership foreign keys remain valid. Authentication accounts, sessions and verification tokens are stored in separate auth tables. No ArtistrySynk account is required.

Email delivery uses generic SMTP through Nodemailer. Verification and reset emails will not be delivered until SMTP is configured. Never use a placeholder auth secret in production.

## API health
- `/api/v1/health`
- `/api/v1/health/ready`

## Checks
Run `npm run typecheck` and `npm run build`.

The PostgreSQL migrations are in `database/migrations/` and are applied in filename order by `npm run db:migrate`, which records completed files in `platform_migrations`. Drizzle definitions are in `api/src/db/schema.ts` and `api/src/db/auth-schema.ts`. Database credentials must remain server-only.

Object storage, queue, CDN and transcoding providers remain deliberately unselected.
