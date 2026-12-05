# Creative Media Platform

Universal creative publishing and distribution for audio, video, images and documents.

- Open to everyone; open publishing with automated safeguards and moderation.
- Creator-controlled visibility and downloads.
- Free public consumption supported by advertising.
- Creator rewards only from eligible, reconciled revenue.
- Independent identity and infrastructure with optional ArtistrySynk integration.
- Mobile-first and low-data-conscious experience.

## Current status
Foundation scaffold. The current frontend is a static responsive discovery prototype with sample content. Authentication, backend APIs, database, real uploads, media processing, streaming, advertising and payouts are not yet implemented.

## Local development
1. Install Node.js 22 LTS and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` for your local database.
3. Run `npm install`.
4. Start the frontend with `npm run dev`.
5. Start the API with `npm run dev:api`.

The API health endpoints are `/api/v1/health` and `/api/v1/health/ready`.

## Checks
`npm run typecheck` and `npm run build`.

## Backend foundation
The first PostgreSQL migration is in `database/migrations/0001_initial_platform_schema.sql`. Drizzle schema definitions are in `api/src/db/schema.ts`. Apply migrations through a controlled migration runner; do not expose database credentials to the browser.

Authentication, object storage and queue providers remain deliberately unselected. See `docs/TECH_STACK_DECISIONS.md`, `docs/DATA_MODEL.md`, `docs/API_CONTRACT_V1.md` and `docs/SECURITY_BASELINE.md`.
