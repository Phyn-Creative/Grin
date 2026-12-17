# GRIN Cloudflare Migration Inventory

Status: discovery complete; implementation not yet switched over.

## Safety boundary
- Work is isolated on the `cloudflare-migration` branch.
- The `main` branch and the live Worker remain unchanged.
- Supabase remains the source of truth until the replacement is migrated and tested.
- Do not commit SQL exports, authentication hashes, user records, tokens, or storage credentials to this repository.

## Verified source database inventory
Read-only catalog inspection of Supabase project `blttlxjevcbxwhdvgmnz` confirmed:
- 53 public tables.
- All 53 public tables have Row Level Security enabled.
- 129 public RLS policies.
- 20 public-schema functions.
- 10 non-internal public-table triggers.
- 152 public indexes.

The 53 table names were independently identified in the local schema export and the live catalog. Their feature areas include profiles, posts, comments, reactions, bookmarks, stories, polls, notifications, conversations, messages, businesses, creators, communities, jobs, marketplace, games, tournaments, reports, blocks, saved content, and usage.

## Existing Cloudflare application
- The project is a React 18 + Vite application.
- `src/worker.js` currently serves the built SPA through the `ASSETS` binding only.
- `wrangler.jsonc` currently has no D1, R2, or Durable Object bindings.
- The frontend currently uses `@supabase/supabase-js` directly.

## Migration architecture to implement
1. D1 for relational application data, preserving UUIDs, relationships, uniqueness, checks, and timestamps where supported.
2. Worker API for authentication, authorization, validation, business logic, and replacing Supabase RPC/functions/triggers.
3. R2 for actual media object bytes, with private/public access behavior intentionally reproduced.
4. Durable Objects or another appropriate Cloudflare mechanism for realtime coordination and multiplayer state, selected after reviewing actual channel behavior.
5. Keep the existing Vite SPA and migrate its data-access layer incrementally rather than rewriting the UI.

## Required implementation gates
- Reconstruct and review all columns, primary/foreign keys, unique/check constraints, indexes, RLS policies, functions, and triggers before finalizing D1 schema.
- Confirm the existing password-hash format and compatibility before promising password continuity. Supabase sessions are not assumed portable.
- Export and verify actual Storage object bytes separately; Storage metadata rows alone are not media backups.
- Import into a non-production D1 database first, compare row counts and relationships, then test all app features.
- Do not change production routing or disable Supabase until the replacement passes acceptance tests.
