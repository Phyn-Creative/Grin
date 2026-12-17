# Grin RLS policy inventory (source: live Supabase catalog)

This is a policy-count and operation inventory, not a replacement for the full policy expressions. The original `USING` and `WITH CHECK` expressions must be captured and translated before API endpoints are considered secure.

| Public table | Policies | Operations |
|---|---:|---|
| businesses | 4 | DELETE, INSERT, SELECT, UPDATE |
| generations | 3 | DELETE, INSERT, SELECT |
| grin_bookmarks | 1 | ALL |
| grin_business_events | 2 | INSERT, SELECT |
| grin_business_follows | 3 | DELETE, INSERT, SELECT |
| grin_business_leads | 3 | INSERT, SELECT, UPDATE |
| grin_business_members | 2 | INSERT, SELECT |
| grin_business_products | 3 | INSERT, SELECT, UPDATE |
| grin_business_services | 3 | INSERT, SELECT, UPDATE |
| grin_business_verification_requests | 2 | INSERT, SELECT |
| grin_businesses | 3 | INSERT, SELECT, UPDATE |
| grin_communities | 4 | DELETE, INSERT, SELECT, UPDATE |
| grin_community_members | 3 | DELETE, INSERT, SELECT |
| grin_community_posts | 4 | DELETE, INSERT, SELECT, UPDATE |
| grin_conversation_members | 3 | INSERT, SELECT, UPDATE |
| grin_conversations | 2 | INSERT, SELECT |
| grin_creator_earnings | 1 | SELECT |
| grin_creator_follows | 2 | ALL, SELECT |
| grin_creator_profiles | 3 | INSERT, SELECT, UPDATE |
| grin_follows | 3 | DELETE, INSERT, SELECT |
| grin_game_challenges | 3 | INSERT, SELECT, UPDATE |
| grin_game_scores | 3 | INSERT, SELECT, UPDATE |
| grin_job_applications | 2 | INSERT, SELECT |
| grin_jobs | 3 | INSERT, SELECT, UPDATE |
| grin_ludo_matches | 1 | SELECT |
| grin_marketplace_listings | 3 | INSERT, SELECT, UPDATE |
| grin_marketplace_saved | 1 | ALL |
| grin_message_reactions | 2 | ALL, SELECT |
| grin_messages | 3 | INSERT, SELECT, UPDATE |
| grin_notifications | 2 | SELECT, UPDATE |
| grin_poll_options | 2 | INSERT, SELECT |
| grin_poll_votes | 1 | ALL |
| grin_polls | 2 | INSERT, SELECT |
| grin_post_comments | 4 | DELETE, INSERT, SELECT, UPDATE |
| grin_post_reactions | 4 | DELETE, INSERT, SELECT, UPDATE |
| grin_post_shares | 2 | INSERT, SELECT |
| grin_posts | 4 | DELETE, INSERT, SELECT, UPDATE |
| grin_private_contact_settings | 3 | INSERT, SELECT, UPDATE |
| grin_professional_profiles | 3 | INSERT, SELECT, UPDATE |
| grin_profiles | 3 | INSERT, SELECT, UPDATE |
| grin_push_subscriptions | 1 | ALL |
| grin_quiz_matches | 1 | SELECT |
| grin_stories | 3 | DELETE, INSERT, SELECT |
| grin_story_replies | 2 | INSERT, SELECT |
| grin_story_views | 3 | INSERT, SELECT, UPDATE |
| grin_tournament_records | 2 | INSERT, SELECT |
| grin_user_blocks | 3 | DELETE, INSERT, SELECT |
| grin_user_reports | 1 | INSERT |
| profiles | 2 | SELECT, UPDATE |
| saved_content | 4 | DELETE, INSERT, SELECT, UPDATE |
| usage | 2 | SELECT, UPDATE |

Total: **129 public RLS policies across 50 tables**. Three of the 53 public tables do not appear in this policy listing; their exact access posture must still be confirmed from the catalog and table grants.

## Security implementation gate

Before shipping any D1-backed route:
1. Capture each policy's role, command, permissive/restrictive mode, `USING`, and `WITH CHECK`.
2. Translate policy semantics into server-side authorization checks.
3. Add negative tests for cross-user reads/writes, especially messages, contact settings, push subscriptions, reports, and private business data.
4. Do not treat frontend hiding or client-supplied IDs as authorization.
