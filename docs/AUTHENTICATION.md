# Authentication Architecture

## Provider
Better Auth 1.7.x with the official Drizzle adapter, PostgreSQL and server-side sessions.

## Identity model
The platform's existing `users` table remains the canonical identity table. Better Auth maps:
- `user.id` to the existing UUID `users.id`
- `user.name` to `users.display_name`
- `user.email` to `users.email_normalized`
- `user.emailVerified` to `users.email_verified`
- `user.image` to `users.image`

The old `auth_subject` column is retained as nullable legacy metadata; new auth records use the existing platform UUID. Content, media and creator-profile ownership foreign keys do not change.

## Auth persistence
- `auth_accounts`: credential account and password hash storage.
- `auth_sessions`: database-backed sessions and session metadata.
- `auth_verifications`: email verification and password reset tokens.

## Enabled flows
- Email/password sign-up and sign-in.
- Email verification required before email/password sign-in.
- Password reset request and completion screens, with active sessions revoked.
- Email normalization to lowercase before persistence, preserving the database uniqueness constraint.
- Built-in rate limits on registration, sign-in and password-reset endpoints.
- Sign-out and current-session lookup.
- `GET /api/v1/me` returns only a minimal profile and denies suspended/closed accounts.

## Email
Nodemailer sends transactional messages through configured SMTP. SMTP host and sender are required for verification and reset delivery. SMTP credentials remain server-only. A real production SMTP account and domain authentication (SPF, DKIM and DMARC) must be configured before launch.

## Rate limiting

Better Auth rate limits are enabled with stricter per-route limits for sign-up, sign-in and password-reset endpoints. The configured storage is in-memory for the current single-instance development deployment. Before running multiple API instances, move rate-limit state to shared secondary storage or a supported shared database store; per-process memory limits are not sufficient across replicas.

## Security controls
- Auth secret is mandatory and at least 32 characters.
- Trusted browser origin is restricted to `APP_ORIGIN`.
- Cookies are HttpOnly and SameSite=Lax; Secure is enabled in production.
- Password reset revokes other sessions.
- API responses never expose password hashes or verification tokens.
- Auth is independent of ArtistrySynk identity and OAuth.

## Not included yet
Social login, MFA/passkeys, role-based admin authorization, rate-limit infrastructure, account recovery operations and production email provider setup. These should be added only when their requirements and operational providers are agreed.
