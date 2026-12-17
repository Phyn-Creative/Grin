# Grin authentication and media migration findings

Verified against the live Supabase project on 2026-12-16. This is an inventory only; no source data or production configuration was changed.

## Authentication inventory

- Current auth user count: 10.
- Email-confirmed users: 9.
- All 10 stored password hashes use the bcrypt format (classification only; hash values were not retrieved or logged).
- The app's existing user IDs are referenced by public-table foreign keys. Preserve these UUIDs in the replacement identity store so existing profiles, posts, conversations, business records, and other relationships remain attached.
- Bcrypt format is encouraging for password continuity, but does not by itself prove that Cloudflare-side verification is compatible. Validate bcrypt cost/version and test a non-production verifier before promising that users can keep their current passwords.
- Existing Supabase sessions and refresh tokens are not assumed portable. Users may need to sign in again after cutover even if password hashes can be reused.

## Media inventory

- Storage bucket: `grin-media`.
- Bucket visibility: public.
- Live object metadata count: 14.
- SQL exports contain storage metadata, not the actual object bytes. The actual files must be copied separately to Cloudflare R2 and checked against object keys/counts before changing any URLs.
- User has four downloaded ZIP archives from the bucket. Keep those originals untouched until the R2 copy is verified.

## Migration implications

1. Build the D1 identity/user tables and public application schema while preserving existing UUIDs.
2. Implement password verification using a tested bcrypt-compatible implementation; never expose hashes or privileged credentials to the browser.
3. Issue new Cloudflare-managed sessions at login; do not attempt to reuse Supabase refresh tokens.
4. Copy all 14 media objects to R2 and verify object keys and readability before switching media URLs.
5. Keep Supabase live as the rollback source until the Cloudflare version passes account, permissions, messaging, upload, and feature regression tests.

## Safety status

- This inspection was read-only.
- No user records, passwords, storage objects, or production Worker settings were modified.
- No production deployment or Supabase shutdown was performed.
