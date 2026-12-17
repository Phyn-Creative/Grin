# Grin Cloudflare migration: application integration map

Branch: `cloudflare-migration`

## Verified frontend coupling

The current `src/App.jsx` is approximately 311 KB and imports the Supabase browser client directly. A source scan of the migration branch found:

- 200 direct `supabase.*` references
- 155 PostgREST `.from(...)` query calls
- 10 RPC calls
- 11 realtime `.channel(...)` subscriptions
- 17 auth API calls
- 8 storage API calls

This is why replacing the client with a small fetch wrapper in one edit would be unsafe: the existing UI relies on Supabase query-builder semantics, nested relationship selects, count/head queries, upserts, RPCs, realtime broadcast/presence, auth session refresh, and storage upload/public URL behavior.

## Integration areas to replace

1. **Authentication and identity** — sign-up/sign-in, persisted sessions, token refresh, password changes/resets if present elsewhere, profile creation, and secure account recovery. Keep existing user IDs where possible. Do not assume Supabase refresh tokens are portable.
2. **Relational data API** — a compatibility layer for the current select/insert/update/delete/upsert/filter/order/limit/count patterns, including nested profile/business/community relations used by the UI.
3. **Server-side authorization** — translate the 129 live RLS policies into explicit Worker authorization checks. The 53 public tables currently have RLS enabled; D1 itself does not reproduce PostgreSQL RLS.
4. **RPC/business operations** — preserve the 20 public functions' behavior, including the conversation, feed statistics, poll counts, post creation, peer read receipt, and usage/generation operations.
5. **Realtime** — replace the 11 channel subscriptions. This includes multiplayer game broadcasts, feed/notification/message events, typing and presence. Select an implementation compatible with the free Cloudflare plan before enabling it.
6. **Media storage** — replace the `grin-media` bucket upload and public URL flow with R2. Actual object bytes are not included in the SQL dump; the downloaded ZIP archives still need a separate verified transfer.
7. **Push notifications** — port the existing secure push-delivery flow, keeping VAPID private material server-side only.

## Recommended implementation sequence

- Build and validate the complete D1 schema from the live catalog, preserving all 53 public tables, primary/foreign keys, unique constraints, checks, and useful indexes.
- Import the public data dump and separately handle auth users/password hashes only after compatibility is proven.
- Implement Worker auth and a server-side data API with policy checks; add automated tests for each sensitive table/action before connecting the UI.
- Implement RPC equivalents and realtime transport.
- Implement R2 upload/download paths and transfer all media archives; verify object counts and sampled URLs.
- Add push delivery, then switch the frontend adapter behind a migration-only feature flag.
- Run regression checks across sign-in, profiles, feed, chat, communities, business/marketplace, jobs, stories, games, and notifications.
- Deploy only to the migration Worker for acceptance testing. Keep production/main and the original Supabase project intact until explicit cutover approval.

## Current safety boundary

No production Worker deployment, Supabase schema mutation, data deletion, or main-branch edit is part of this phase. The migration branch currently contains inventory/planning documentation only. Secrets and raw database exports must never be committed to Git.
