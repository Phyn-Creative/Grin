# Grin Cloudflare Migration

## Status

Planning and backend foundation only. This migration branch is isolated from `main`. No production cutover has occurred. Keep the Supabase project, exports, and media archives intact until the replacement is validated.

## Confirmed source inventory

- 53 public PostgreSQL tables.
- 129 public RLS policies.
- 20 public database functions.
- 10 public triggers.
- 10 Supabase Auth users.
- 14 rows in `storage.objects` (metadata only; actual media bytes must be copied separately).
- Existing app is React 18 + Vite 6 and is served by a Cloudflare Worker through the `ASSETS` binding.
- Existing client code uses `@supabase/supabase-js`; it must remain in place until the replacement API is implemented and tested.

## Target architecture

- **D1**: relational application data. Preserve UUIDs, timestamps, uniqueness, check constraints, and foreign-key relationships where supported.
- **Worker API**: authentication, authorization, application queries, RPC replacements, notification workflows, and validation. Every request must derive the acting user from a verified session; never trust a client-supplied user ID for ownership.
- **R2**: media object bytes, with object keys/URLs recorded in D1. Preserve existing paths where feasible and verify object counts and checksums before cutover.
- **Durable Objects / Worker coordination**: evaluate for live presence and multiplayer state only after auditing the current realtime event contracts.
- **Static assets**: retain the current Vite build and `ASSETS` SPA routing.

## Migration phases

1. Inventory exact columns, constraints, indexes, foreign keys, RLS policies, functions, triggers, auth records, buckets, and media objects.
2. Create a D1 schema migration and test it locally.
3. Implement Worker auth and API primitives, including ownership checks and session rotation/revocation.
4. Port each feature area and replace Supabase RPC/realtime behavior without removing existing UI features.
5. Import users and data while preserving IDs and relationships; verify row counts and referential integrity.
6. Copy media bytes to R2 and verify every referenced object.
7. Run end-to-end tests against a staging Worker; only then plan a controlled cutover.

## Important compatibility and safety notes

- PostgreSQL exports are not directly executable by SQLite/D1. Types, defaults, arrays, JSONB, timestamp handling, sequences, policies, functions, triggers, and extensions require deliberate translation.
- Supabase RLS is not automatically enforced by D1. Equivalent authorization must be implemented and tested in the Worker before any endpoint is exposed.
- Supabase sessions are not portable to a custom auth implementation. Preserve password hashes only after verifying their exact format and a safe compatible verification strategy. Do not force password resets without testing the existing hashes.
- Storage metadata rows are not the media files themselves. The original bucket and all ZIP archives remain the source of truth until R2 copies are verified.
- Do not add secrets, SQL data dumps, auth hashes, tokens, or user media to Git.
- Do not change the production Worker or merge this branch into `main` during the migration build.

## Public table inventory

`Green Table Data`, `businesses`, `generations`, `grin_profiles`, `grin_posts`, `grin_bookmarks`, `grin_businesses`, `grin_business_events`, `grin_business_follows`, `grin_business_leads`, `grin_business_members`, `grin_business_products`, `grin_business_services`, `grin_business_verification_requests`, `grin_communities`, `grin_community_members`, `grin_community_posts`, `grin_conversations`, `grin_conversation_members`, `grin_creator_earnings`, `grin_creator_follows`, `grin_creator_profiles`, `grin_follows`, `grin_game_challenges`, `grin_game_scores`, `grin_jobs`, `grin_job_applications`, `grin_ludo_matches`, `grin_marketplace_listings`, `grin_marketplace_saved`, `grin_messages`, `grin_message_reactions`, `grin_stories`, `grin_notifications`, `grin_polls`, `grin_poll_options`, `grin_poll_votes`, `grin_post_comments`, `grin_post_reactions`, `grin_post_shares`, `grin_private_contact_settings`, `grin_professional_profiles`, `grin_push_subscriptions`, `grin_quiz_matches`, `grin_quiz_answers`, `grin_story_replies`, `grin_story_views`, `grin_tournament_records`, `grin_user_blocks`, `grin_user_reports`, `profiles`, `saved_content`, `usage`.

## Next engineering task

Generate and validate the D1 schema from the complete source definitions plus live catalog metadata. Do not infer missing constraints or indexes from table names alone. Capture all RLS policy expressions and function/trigger bodies as migration requirements before replacing them.
