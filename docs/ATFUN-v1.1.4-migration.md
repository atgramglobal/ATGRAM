# ATFUN v1.1.4 legacy app migration

## Source and migration rule

Reference source: `ATFUN-v1.1.4-HOME-STORY-CIRCLES.html` (2.36 MB, 10,740 lines, 91 script tags, 743 delegated action occurrences across 526 distinct `data-a` action names). It is a standalone browser prototype, not the production app backend. Its local accounts, founder checks, localStorage/IndexedDB records, simulated service panels, and preview-only API connection screens are not production authorization or cloud data.

**Do not replace the Lovable app with this HTML, embed it as an iframe, copy its local authentication, or trust its client-side founder/admin checks.** Rebuild the user-facing capabilities as native React routes/components using the existing ATFUN Supabase authentication, private media storage, database RLS, validated server functions, and staff-role checks. Preserve existing production features and user data. Do not create a second account system or duplicate social database.

## Feature inventory from the reference

### Core social and creator experience
- Home feed with photo, video, text, and multi-media posts; captions, hashtags, mentions, music credit, location, audience controls, post sharing, downloads, and feed recommendations.
- Instagram-style profiles with avatar/cover, bio, stats, follower/following lists, sub-profiles, highlights, profile post grid, and a full-screen post/Reel viewer.
- Stories: photo/video/text stories, 24-hour expiry, segmented progress, pause/resume, previous/next, replies, reactions, reshares, views/viewer list, highlights, polls, quizzes, question stickers, and owner delete.
- Reels: vertical full-screen viewer, For You/Following/Popular/Latest feeds, swipe/scroll navigation, tap-to-pause, double-tap like, comments, save/repost/share, sound discovery, creator search, optional auto-scroll, and creator-side upload/cover/analytics.
- Creator Studio: post/Reel analytics, content planning, publishing drafts, and creator tools.
- Music and sound discovery: post music credits, sound pages, trending sounds, and links to licensed/provider-hosted playback.

### Messaging and communities
- Direct and group conversations, group creation/invites, voice notes, attachments/media, reactions, read receipts, typing/presence, message drafts/retry, shared links/files, and conversation search.
- Public channels/broadcast pages with follower-only participation, reactions, voice/photo broadcasts, and moderation.
- Private invitation-only groups, membership requests/invites, group discussion, shared files/media, events, reminders, calendar, ticket registration, QR check-in, and event memories.
- Interest communities with pages, discovery, membership, and discussions.

### Discovery and utility spaces
- Explore people, posts, hashtags, channels, private groups, Reels, and sounds.
- Shopping marketplace: product catalogue, seller shops, product listing, cart, orders, delivery and buyer/seller workflows.
- Services directory/marketplace, business pages, advertising campaign drafts, jobs/careers, education, office/productivity tools.
- Language and translation, dictionary, Bible, Qur'an, religious books, world data/statistics, weather, sports updates, news, live TV, live radio, music, and games.
- Customer support/help, safety/appeals, account verification, Recently Deleted/trash, offline/data saver, accessibility preferences, backup/restore, account switching, and sub-profiles.
- Founder command center, feature flags, deployment/diagnostic panels, runtime error reporting, integration inspectors, and backend connection workspaces.

## Existing Lovable implementation to reuse

The connected project is a React + TanStack Start application backed by Supabase. It already has working native implementations for authentication/profile creation, feed, photo/text posts, likes, threaded comments and comment recovery, follows/private follow requests, profiles, explore, direct messages/realtime, notifications, presence, sub-profiles, account switching, moderation/admin, media sharing, post locations/music tags, and ATFUN AI. Reuse these instead of cloning the standalone prototype versions.

Current main route/components include:
- `src/routes/_authenticated/feed.tsx`, `explore.tsx`, `new.tsx`, `u.$username.tsx`, `inbox.tsx`, `chat.$userId.tsx`, `notifications.tsx`, `settings.tsx`, `admin.tsx`
- `src/components/AppShell.tsx`, `PostCard.tsx`, `SubProfilesManager.tsx`, `NotificationBell.tsx`, `AiChat.tsx`
- Database migrations in `drizzle/migrations/`; private media bucket and RLS are mandatory.

## Migration sequence

Work in small, reviewable, buildable stages. After each stage, add focused tests, verify mobile and desktop layouts, verify signed-in flows, and update the checklist below. Never claim a feature is live until its server-backed flow and permissions are tested.

### Stage A — social media parity (highest priority)
- [ ] Profile grid opens posts in an immersive, full-screen, vertically navigable viewer, with comments/actions accessible and proper back/close behavior.
- [ ] Native Reels route and vertical viewer, including feed tabs, creator discovery, interactions, sound/music metadata, and creator publishing.
- [ ] Native Stories: create/view/reply/react/seen list/highlights/polls/quizzes/questions and strict 24-hour expiry.
- [ ] Multi-photo/video post publishing and playback; private media permissions and safe upload limits.
- [ ] Bookmarks, reposts, post editing, mentions, hashtag pages, and feed ranking controls where not already present.

### Stage B — messaging and community parity
- [ ] Group chats, invitations, attachments, voice notes, reactions, read receipts, typing state, drafts/retry, and shared files/links.
- [ ] Public channels and private groups with membership controls, moderation, broadcasts, and media.
- [ ] Communities, group events, calendar/reminders, registration/tickets, and QR check-in.

### Stage C — creator and commerce
- [ ] Creator Studio, content planner, post/Reel analytics, cover selection, and creator tools.
- [ ] Marketplace catalogue, seller accounts, cart, orders, fulfilment and disputes.
- [ ] Business pages, services marketplace, jobs/careers, education/office tools, and advertising drafts.
- [ ] Payment activation only after a provider is selected, credentials are configured server-side, webhook verification and refunds/disputes are implemented, and tests pass.

### Stage D — content, utilities, and platform operations
- [ ] News with source attribution/moderation; live TV/radio/music only through verified legal providers and supported embeds.
- [ ] Language/translation, dictionary, scripture/religious libraries with vetted source text, world data, weather, sports, and games.
- [ ] Support tickets, account appeals, verification workflows, offline/data saver, accessibility, account export/deletion, and secure cloud backup.
- [ ] Founder/staff operations tools rebuilt with server-side role authorization and audit logs only; never migrate browser-side founder gates as security.

## Prototype-only items and production gates

The old file explicitly describes many workspaces as local drafts, local-device storage, simulated diagnostics, or placeholders. These are reference designs, not working cloud services. They must be labelled as drafts or remain disabled until implemented. This applies especially to payments, advertising delivery, job applications, marketplace orders, public business listings, support ticket submission, verification, live streaming, carrier-free data, TV/radio/music catalogues, AI media generation, and any feature requiring licensed data or external providers.

Move all persistent user-owned data to Supabase with RLS and storage policies. Use database timestamps and scheduled server cleanup for expiring Stories and Recently Deleted items. Never rely on browser clocks, localStorage, hidden UI controls, or client-side role flags for security or expiry.

## Completion criteria

- Feature works across devices and accounts, not just in one browser.
- RLS/authorization tests cover owner, viewer, blocked user, private account, and staff roles as applicable.
- Upload, loading, empty, error, retry, and deletion/recovery states are present.
- Mobile Android and desktop layouts are checked.
- Tests/build/lint pass; migrations are reviewed; no secrets or private media URLs are committed.
- Existing ATFUN users, posts, profiles, messages, and account access remain intact.




## Reels parity batch — December 9, 2026

- [x] Added native For You, Following, Popular and Latest feed tabs; Following includes the signed-in user's own posts and followed accounts.
- [x] For You uses a lightweight engagement/recency ranking; Popular sorts by like count; Latest is chronological.
- [x] Added video tap-to-pause and tap-to-resume controls with a visible play/pause affordance; existing double-tap like and FULL SCREEN/FIT SCREEN controls remain available.
- [ ] Validate tab privacy/filtering, ranking, snap scrolling, playback and responsive layout in the Lovable preview with multiple accounts. The commits have not yet produced a GitHub Actions run; do not treat this batch as build-verified.

## Implementation progress — December 8, 2026

- [x] Profile post grid opens an immersive, vertically scrollable post viewer.
- [x] Native Stories feed rail added: image/video uploads are stored under the authenticated user's `stories/` media folder, and story rows expire after 24 hours.
- [x] Stories database migration added with RLS enforcing existing profile visibility rules and owner-only creation/deletion.
- [x] Story engagement: multiple stories per owner, previous/next navigation, view receipts/counts, reactions and private story replies.
- [x] Native vertical Reels route added for video posts, with block/mute filtering and immersive post controls.
- [x] Reels added to desktop and mobile navigation.

**Deployment/testing status:** These are source-code commits on `main`. The Stories migrations `0014_stories.sql` through `0017_story_replies.sql` still need to be applied by the project's migration/deployment process before all new Story functions can work against the live database. No successful build, lint, browser preview, or end-to-end test has been recorded yet; do not treat these items as production-verified.


Additional source inventory and parity checklist: `docs/ATFUN-v1.1.4-source-inventory.md`. Security and reliability fixes include encrypted saved-account refresh tokens, validated media MIME types/extensions/size, and surfaced chat query/send errors. These changes are committed but not build-verified.

## Additional native parity work committed — not yet build-verified

- [x] Saved posts/bookmarks: per-user private saved-post records, save/unsave action and Saved Posts page. Database migration `0018_saved_posts.sql`.
- [x] Post caption/text editing: owner-only edit dialog and database update policy. Migration `0019_post_edit.sql`.
- [x] Groups & Communities: create public/private communities, discover accessible groups, join public groups, request private membership, cancel/leave, and approve requests as owner. Migration `0020_communities.sql`.
- [x] Community discussions: public/member-readable discussion feed, active-member posting, and author/owner/admin/moderator deletion. Migration `0021_community_discussions.sql`.

**Database gate:** Migrations `0018`–`0021` must be applied in order after the existing migrations. Community RLS uses security-definer helper functions to avoid recursive policy evaluation and protects the owner role from self-removal. Apply and verify in the connected Supabase project before treating these features as live.

### Additional social parity — Story Highlights
- [x] Persistent Story Highlights copied into independent user media paths, named, shown on profiles, viewable as images/videos, and removable by profile owners.
- [ ] Apply `0022_story_highlights.sql` and verify RLS and storage operations before production use.

### Interactive Story stickers
- [x] Story owners can add polls, quizzes with a correct option, and question prompts. Viewers can respond; response RLS limits visibility to respondent and story owner.
- [ ] Apply `0023_story_interactive_stickers.sql` and test with multiple accounts before release.


### Group messaging foundation
- Native group creation, username-based member addition, member list, and realtime group chat have been added using dedicated group tables and RLS in migration `0024_group_messaging.sql`.
- Apply the migration and complete multi-account authorization/realtime verification before production use. Attachments, member-management controls and read receipts are not yet included.


## Multi-photo publishing batch — December 9, 2026
- [x] New-post composer accepts up to 10 photos in one post or one supported video; video selections cannot be mixed with other media.
- [x] Multi-photo uploads are stored in the authenticated user's existing private media bucket and linked to the post through `post_media`.
- [x] Added owner-controlled insert/delete and authenticated post-visible read policies for attachment metadata; post deletion cascades attachment rows.
- [x] Feed/Reels PostCard reads attachment metadata, creates signed media URLs, and provides next/previous carousel controls.
- [ ] Apply migration `0033_post_media.sql` in the project's database migration process; verify RLS, cleanup, carousel and multi-account visibility. Build/lint/preview checks are pending.

## Reposts and multi-photo posts — December 9, 2026

- [x] Added a persistent per-user repost table with a unique user/post key and row-level policies for creating and removing only the signed-in user's repost.
- [x] Repost actions are available from standard feed cards and immersive Reels; the UI reflects the current user's repost state and supports undo.
- [x] Multi-photo composer supports up to 10 photos per post (or one video); feed/Reels cards expose previous/next media controls.
- [ ] Apply migrations `0033_post_media.sql` and `0034_post_reposts.sql` through the connected database migration process and verify owner/viewer/block/private-profile RLS behavior.
- [ ] Confirm GitHub Actions build, lint and tests, then verify the flows in Lovable preview on Android and desktop. These commits are not yet production-verified.


### Multi-photo swipe navigation — December 9, 2026
- [x] Added horizontal touch-swipe navigation to multi-photo carousels in the standard feed and immersive Reels/profile viewer.
- [x] Swipe detection ignores predominantly vertical gestures and requires a clear horizontal movement; existing previous/next controls remain available for accessibility and desktop use.
- [ ] Verify touch gestures on Android/iOS and ensure vertical feed scrolling remains natural in the Lovable preview. Build and browser checks are pending.


### Post editing and touch-navigation follow-up — December 9, 2026
- [x] Complete mention autocomplete in the immersive post-edit dialog, including selecting a suggested account and inserting its username.
- [x] Use the imported React touch-event type explicitly for carousel swipe handlers.
- [ ] Validate mention notification behavior after caption edits; caption editing currently updates the post text and does not itself guarantee a notification is sent for newly added mentions.
- [ ] Verify swipe behavior and compile in CI; workflow results are pending/not yet available.


### Group-chat attachment parity — December 9, 2026
- [x] Added a group composer attachment control for supported photos, videos, audio files and PDFs (20 MB per file).
- [x] Attachments upload into the existing private media bucket under the authenticated sender's folder; metadata is tied to the group and message with membership-checked RLS.
- [x] Group members receive expiring signed media URLs; attachment metadata updates through Supabase Realtime.
- [x] Message-send failures clean up uploaded objects and the just-created message; senders and group owners can remove attachment objects when deleting messages.
- [ ] Apply `0035_group_message_attachments.sql` after migrations `0033` and `0034`; validate upload, download, deletion and membership changes with multiple accounts. Build/lint and Android/desktop preview verification are pending.


### Group-chat voice notes — December 9, 2026
- [x] Added microphone recording controls to group chats using the browser's MediaRecorder API, with recording timer and stop control.
- [x] Recorded audio is attached to a message using the same private storage and membership-checked attachment flow; supported WebM and MP4 recording formats.
- [ ] Apply `0036_group_voice_notes.sql` after `0035_group_message_attachments.sql`; test microphone permission, recording and playback on Android and desktop. Build/lint and device verification remain pending.


### Direct-message attachments — December 9, 2026
- [x] Added one-to-one message attachments for photos, videos, audio and PDFs, with a 20 MB per-file limit.
- [x] Attachment metadata is tied to the existing message and its sender/recipient; RLS restricts reads to conversation participants and inserts/deletes to the sender.
- [x] Signed media URLs, realtime metadata refresh and cleanup on failed sends are included.
- [ ] Apply `0037_direct_message_attachments.sql` after the group messaging migrations; verify two-account privacy and upload/download/delete behavior on Android and desktop. Build, lint and device verification remain pending.


### Direct-message voice notes and private media hardening — December 9, 2026
- [x] Added browser MediaRecorder voice-note capture to one-to-one chats, including microphone permission handling, elapsed-time display, stop control, and attachment handoff through the existing message send flow.
- [x] Enforced the same 20 MB attachment limit for recorded voice notes; WebM/Opus and MP4 recordings use the existing audio MIME allowlist.
- [x] Added migration `0038_private_dm_media.sql` to remove group and direct-message attachment objects from the broad authenticated-media read policy; group media is readable only to current group members, and direct-message media only to the two conversation participants. Storage paths are constrained to the authenticated sender and the correct conversation folder.
- [ ] Apply migrations `0037_direct_message_attachments.sql` and `0038_private_dm_media.sql` after prior group migrations; verify storage access with sender, recipient, unrelated signed-in account, non-member, and signed-out visitor.
- [ ] Confirm the latest build and automated tests, then test microphone permission, recording, playback and attachment privacy on Android and desktop. Formatting/lint currently reports repository-wide Prettier violations and remains outstanding.


### Private attachment storage authorization — December 9, 2026
- [x] Hardened the shared media bucket so group-chat and direct-message attachment objects are excluded from the broad authenticated read policy.
- [x] Added storage read policies that verify the exact attachment metadata row, sender-owned storage path, and current group membership or direct-message participant relationship before issuing signed media access.
- [x] Added database path constraints tying attachment objects to the sender's folder and the corresponding conversation, preventing a sender from attaching an arbitrary existing media path.
- [ ] Apply migration `0038_private_dm_media.sql` only after `0035_group_message_attachments.sql` and `0037_direct_message_attachments.sql`; validate sender, recipient/member, unrelated authenticated account, and signed-out access. Existing group and direct-message signed URL playback must be checked after migration.


### Repository formatting cleanup — December 9, 2026
- [x] Applied Prettier formatting across tracked TypeScript and TSX source files.
- [x] Ran ESLint automatic fixes and confirmed `prettier --check "**/*.{ts,tsx}"` passes.
- [x] GitHub Actions confirms the production build, automated tests, Prettier check, and lint command pass. The lint report retains non-blocking explicit-`any` warnings for a later type-safety pass.


### Native public channels — December 9, 2026
- [x] Replaced the placeholder Public Channels page with channel discovery and search, channel creation with unique handles, owner-controlled text broadcasts, follow/unfollow, and follower-only comments.
- [x] Added migration `0039_public_channels.sql` with row-level security for channel ownership, follows, broadcasts, and comments; comments are linked to both the post and channel to prevent cross-channel reference mismatches.
- [ ] Apply migration `0039_public_channels.sql` after `0038_private_dm_media.sql`; test creation, handle collisions, following, broadcast publishing, comment permissions, and deletion with owner/follower/unrelated accounts.
- [x] Applied Prettier formatting to the channel route and generated database types; the formatting workflow completed successfully. Full verification on the formatted commit is being rerun.
- [ ] Verify the channel screens in Lovable preview and on Android. Image and voice broadcasts, channel photo editing, and realtime broadcast refresh remain follow-up work.

### Public channel photo and voice broadcasts — December 9, 2026
- [x] Channel owners can attach a photo to a broadcast or record a voice broadcast in-browser; recordings and uploads are limited to 20 MB.
- [x] Media is stored in the existing authenticated media bucket under the owner's `channels/{channelId}/` folder, with signed URLs used for playback and image display.
- [x] Broadcast deletion also removes its stored media object; failed publication cleans up an uploaded object.
- [x] Added migration `0040_channel_media_broadcasts.sql` and generated Supabase types for optional channel post media.
- [ ] Apply `0040_channel_media_broadcasts.sql` after `0039_public_channels.sql`; verify image upload, microphone permissions, audio playback, media deletion and authorization with owner/follower/unrelated accounts.
- [ ] Confirm GitHub Actions build, tests, formatting/lint and Lovable Android/desktop preview before release.
- [x] Formatter workflow normalized the channel route after the initial verification caught formatting-only lint errors; a fresh verification run is required against the formatted commit.

### Channel profile photos and live updates — December 9, 2026
- [x] Channel owners can upload a JPG, PNG or WebP profile photo (maximum 5 MB); old photo objects are cleaned up after replacement.
- [x] Channel photos display in the channel directory and channel profile using expiring signed URLs.
- [x] Added Supabase Realtime subscriptions for channel metadata, follower changes, broadcasts and comments; query caches refresh when changes arrive.
- [x] Added migration `0041_channel_profiles_realtime.sql` and updated generated channel types.
- [ ] Apply migration `0041_channel_profiles_realtime.sql` after `0040_channel_media_broadcasts.sql`; confirm the four channel tables are included in the Supabase Realtime publication.
- [ ] Verify photo upload/replacement and realtime changes across owner, follower and unrelated signed-in accounts, then test Android and desktop preview.
- [x] Prettier/ESLint formatter completed for the channel profile and realtime source changes; final CI verification is running on the formatted main branch.

### Channel owner management — December 9, 2026
- [x] Channel owners can edit the channel name, unique handle and description without changing the existing channel profile layout.
- [x] Added a confirmed permanent-delete action restricted by the channel owner check and existing database row-level security.
- [x] Channel deletion relies on the channel foreign-key cascade to remove follower records, broadcasts and their comments; the route collects channel-owned broadcast media and avatar paths before deleting the channel, then removes those stored objects after the database delete succeeds.
- [ ] Verify editing, duplicate-handle errors, cancellation and deletion with owner/follower accounts; confirm storage cleanup and database cascade behavior in Supabase after migrations 0039–0041 are applied.
- [ ] Run GitHub Actions verification and test the owner controls in Lovable preview on Android and desktop.

### Public channel moderation — December 9, 2026
- [x] Added comment deletion for the comment author and channel owner, matching the existing database row-level DELETE policy.
- [ ] Verify author, owner and unrelated-follower permissions and realtime updates in the connected Supabase project after migrations `0039`–`0041` are applied.

### File-based route registration repair — December 9, 2026
- [x] Identified that the committed TanStack route tree omitted newer page files, including Reels, Channels, Communities, Groups, Calls, Saved, Hidden, Public Groups and Group Chat. Existing navigation links could therefore resolve to missing routes.
- [x] Made the TanStack Start route source and generated-tree paths explicit in `vite.config.ts`, using the supported Start/Vite route generator rather than the standalone Router CLI.
- [x] Added automated route coverage for every authenticated navigation destination, including parameterized community, group-chat, direct-message and profile pages.
- [ ] Confirm the build regenerates the route tree from all files in `src/routes/`, verify all route-coverage tests pass, and test direct navigation plus in-app links in Lovable preview on Android and desktop.
- [ ] Compare each opened page against the supplied `ATFUN-v1.1.4-HOME-STORY-CIRCLES.html` prototype and correct any remaining layout differences without redesigning the prototype.

### Route coverage hardening — December 9, 2026
- [x] Expanded automated route matching tests to cover all public entry points and authenticated destinations, including dynamic community, group-chat, direct-chat, profile, AI thread, and share routes.
- [x] Fixed a malformed JSX expression in the mobile navigation drawer that prevented formatting and production builds from completing.
- [ ] Verify the formatted main-branch commit with a fresh production build, full route-registration check, automated tests, and lint.

### Shared navigation and shell parity — December 9, 2026
- [x] Restored the supplied prototype's shared fixed top bar on all non-Reels pages instead of replacing it with a different destination-title header.
- [x] Matched the header's 64 px height, dark navy surface, compact five-column layout, menu/logo/wordmark/search/settings/sign-out controls and narrow-phone spacing.
- [x] Replaced the red dropdown menu with the prototype-style left drawer: capped 300 px width, dark card surface, blue menu heading, green edge and independently scrollable destinations.
- [x] Matched the fixed seven-item bottom navigation: Home, Reels, Create, Messages, ATFUN AI, Notifications and Profile; restored the exact “Messages” label, 27 px icons, 11 px labels, 70 px bar and navy styling.
- [x] Removed the desktop-only sidebar and generic destination header so the same shared navigation remains consistent across screen sizes.
- [ ] Compare each individual page body against the supplied prototype and correct remaining differences in its layout, spacing, colors, typography and controls without replacing the original design.
- [ ] Verify the updated shell and every destination in the Lovable preview on Android and desktop; CI verifies compilation and route matching, not visual rendering on the user's device.

### Home and Stories visual-parity pass — December 9, 2026
- [x] Reworked the Home Stories rail to use the prototype's compact circular story previews, media thumbnails, centered blue create-story control, and account labels; the signed-in user's existing story is shown first.
- [x] Moved suggested-account cards from directly under Stories into the feed after every five posts, matching the prototype's recommendation placement.
- [x] Added Home feed search, All/Following/Videos/Photos/Text filters, and Latest/Popular sorting using the currently loaded feed posts.
- [ ] Verify story thumbnail signed URLs, video previews, create-story upload, filter accuracy across paginated posts, and the exact mobile spacing in the Lovable Android preview. The feed search currently filters posts already loaded by pagination; it does not search the entire database.
- [ ] Confirm the latest production build, automated tests, formatting and lint in GitHub Actions.
- [x] Applied Prettier and ESLint auto-fixes to the Home/Stories changes; the formatting workflow completed successfully. A fresh verification run is being triggered against the formatted main-branch state.

### Fixed navigation and Home layout parity — December 9, 2026
- [x] Rebuilt the authenticated top header around a centered 480px content rail and restored the prototype's menu, ATFUN wordmark, Explore, Safety, Security/Privacy, Settings, Friends and account-switching controls.
- [x] Moved sign-out into the drawer so the top header retains the prototype's account-switch control.
- [x] Centered the seven-item bottom navigation in the same 480px rail and increased its reserved height to 76px, including Android safe-area spacing.
- [x] Removed the extra Home title/refresh row so the story circles are the first Home content, followed by the yellow search/filter/sort panel as in the prototype.
- [x] Matched the story rail's 78px item width, 9px horizontal gap, circular 68px media previews and grey viewed ring. Viewed status is read from the signed-in viewer's story-view records.
- [ ] The Safety and Security header shortcuts currently lead to the existing Settings page; dedicated safety/security checkup screens are not yet implemented.
- [ ] Confirm the latest formatted commit's production build, route registration, automated tests, formatting and lint. Visual verification in the Lovable Android preview is still required.
- [x] Prettier and ESLint auto-fixes completed successfully for the final Home/header/Stories source changes. The production build, route registration and automated tests passed on the same source state before formatting; a fresh Verify run is triggered by this documentation commit to validate the formatted main branch.

### Story composer parity — December 9, 2026
- [x] Replaced direct story-file upload from the story circle with the prototype-style Create story composer.
- [x] Added photo/video selection and preview, optional caption, two-choice poll, question sticker, and three-choice quiz with a selectable correct answer.
- [x] Story media, caption, and optional sticker records are saved using the existing stories and story_stickers tables. If sticker saving fails after the story itself is created, the user receives a warning rather than losing the published story.
- [x] Story source formatting and ESLint auto-fixes completed successfully on the latest main-branch source.
- [ ] Final Verify workflow is being run against the formatted source; Android preview interaction still needs manual confirmation.

### Story viewing and sticker-response parity — December 9, 2026
- [x] Added tap-to-full-screen viewing for story photos and videos; tapping the media again returns to the normal story controls.
- [x] Repositioned the story viewer's highlight, delete, pause and close controls so they do not overlap on owner stories.
- [x] Story owners can now see submitted question-sticker answers and poll/quiz response totals; viewers see their own saved question answer and cannot submit another answer to the same sticker.
- [x] The story composer now has separate Add photo and Add video controls and includes the prototype's poll, question and quiz guidance text.
- [ ] Verify the final formatted main-branch source with production build, route registration, automated tests, formatting and lint. Test story creation, full-screen media toggling, sticker voting/answers and owner response visibility with two accounts in Lovable preview.

### Home feed availability and prototype coverage — December 9, 2026
- [x] Confirmed Home is the authenticated `/feed` route and includes Stories, feed search, All/Following/Videos/Photos/Text filters, Latest/Popular sorting, post cards, and suggested accounts after every five posts.
- [x] Fixed Home loading so an older Supabase project without the optional `hidden_posts` table (migration `0025_hidden_posts.sql`) can still open the feed. If the table exists, hidden-post filtering continues to apply; only a missing-table response is treated as an empty hide list.
- [ ] Verify Home opens in the user's Lovable preview and confirm whether migration `0025_hidden_posts.sql` has been applied. If the feed still reports an error, capture the exact Supabase error to identify any additional missing schema or access-policy issue.
- [ ] Compare Home on Android against the supplied prototype for remaining visual/content differences. GitHub CI does not validate the live Supabase schema or Android rendering.

### Multi-photo schema resilience — December 9, 2026
- [x] Removed the `post_media` relationship from the shared core post select so Home, Explore, Reels, Saved, Hidden and profile post queries do not depend on migration `0033` being present in the live database.
- [x] PostCard now loads multi-photo metadata independently. If the table or its PostgREST relationship is not yet available, the card falls back to the primary post image/video and the feed remains usable.
- [ ] Apply `0033_post_media.sql` to enable multi-photo carousel metadata in the live project; verify carousel behavior after the schema cache refreshes.
- [ ] Verify build, tests, formatting and lint in GitHub Actions, then retest Home in Lovable preview.

### Reliability audit follow-up — December 9, 2026
- [x] Confirmed the latest production build succeeds and all authenticated/public route files register.
- [x] Confirmed the previous verification failure was limited to Prettier lint errors in `PostCard.tsx`; the formatting workflow committed the correction at `018988729827843ff894e535ab61c8fcd1845d21`.
- [x] Removed the `post_media` relationship from the shared post select; optional multi-photo metadata is now isolated from the core feed query.
- [ ] Re-run the full verification workflow on the formatted branch head and inspect the result before declaring the code changes verified.
- [ ] Live Supabase schema and storage policies cannot be proven from repository CI; deployment migrations and actual device navigation still require preview/backend verification.
