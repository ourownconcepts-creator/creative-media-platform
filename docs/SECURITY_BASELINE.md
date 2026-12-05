# Security Baseline v1.0

## Authentication and sessions
- Select a maintained authentication provider or library before implementing login.
- Store password hashes only if operating a first-party password system; use a modern password hashing algorithm and managed parameters.
- Use secure, HttpOnly, SameSite cookies for browser sessions where applicable.
- Require verified email before high-risk account actions.
- Rate-limit login, signup, password recovery and verification attempts.
- Provide session revocation and account recovery.

## Authorisation
- Deny by default.
- Check object ownership and visibility on every server request.
- Never accept client-provided role, owner ID or moderation status as authority.
- Separate ordinary user, moderator and administrator permissions.
- Require stronger authentication for sensitive administrative operations.

## Upload safety
- Allowlist supported media families and formats.
- Enforce byte limits and quotas on the server.
- Verify file signatures and inspect actual content; do not trust extension or MIME header alone.
- Generate opaque object keys; do not use user filenames as storage paths.
- Upload into private quarantine.
- Scan before making media available.
- Re-encode images and transcode media in isolated workers.
- Protect against decompression bombs, parser exploits and oversized metadata.
- Keep originals private and use generated delivery renditions.

## Data protection
- TLS in transit and encryption at rest through the selected providers.
- Secrets only in environment/secret manager; never commit credentials.
- Minimise personal data and define retention/deletion policies.
- Keep private content out of public search and CDN caches.
- Avoid logging tokens, passwords, private object URLs or unnecessary personal information.

## Operational security
- Audit privileged actions and moderation decisions.
- Monitor unusual upload rates, failed logins and suspicious traffic.
- Back up database and test restoration.
- Patch dependencies and run automated dependency/security checks.
- Maintain incident response and vulnerability disclosure procedures.

## Launch gate
No production upload feature until private storage, server-side ownership checks, file-signature validation, quarantine, scanning, processing isolation and safe delivery are implemented and tested.
