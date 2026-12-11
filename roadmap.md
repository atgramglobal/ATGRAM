# ATFUN roadmap (master spec, staged)

## Done
- [x] Repair pass — restored photo-description and profile-sharing controls; real signed-in flows passed and the preview compiles
- [x] Accessibility — real AI Gateway photo descriptions, editable and saved on posts; generated and manually edited descriptions checked with a signed-in account
- [x] Sharing — owner-approved public metadata plus grey-circle brand image; signed-out profile/post pages checked and deleted-post links become unavailable
- [x] Performance — cached identity, compressed photo preparation and smaller welcome images; signed-in feed measured at 1.0–1.2 seconds locally (connection-dependent, not guaranteed)
- [x] Photo posts, likes, comments, follows, DMs (realtime), profiles, explore
- [x] Post reporting, account blocking (enforced in database)
- [x] Stage 1: purple/blue/magenta/teal rebrand, dark (default) + light + system theme, reduced motion, welcome "Connect. Create. Discover."

## Next stages (open)
- [ ] Day 3 — Rich posts and voice notes
  - [x] Text-only posts with short colorful backgrounds and expandable long text — signed-in create/reload/profile checks passed
  - [ ] Music tags and tappable post locations
  - [ ] Voice comments and direct messages
  - [ ] Recently Deleted for posts
- [ ] Session 1 UI/social polish — emerald borders in both themes; seven labeled bottom tabs with Messages before ATFUN AI and a golden Notifications bell; real online indicators; comment likes/replies/pinning; universal sharing/downloads
  - [x] Emerald rectangular outlines remain #22C55E in light and dark mode
  - [x] Seven labeled navigation tabs in screenshot order: Home, Reels, Create, Messages, ATFUN AI, Notifications, Profile; golden Notifications bell
  - [x] Real likes/comments/follows/follow-request activity, unread badge and mark-as-read; signed-in read/write checked
  - [x] Genuine online indicators (5-min heartbeat, green dot, Activity Status privacy toggle, block-aware)
  - [x] Comment likes, threaded replies, owner pinning, author/owner soft-delete with 30-day restore window
  - [x] Universal media sharing (native share sheet with file, download to device, link fallback) on photo posts
- [ ] Session 2 — independent account switching plus sub-profiles; founder verification and paid verification
  - [x] Founder blue ticks (staff-only, database-protected) on posts and profiles
  - [x] Device account switcher (up to 5 saved sign-ins, add/remove)
  - [x] Sky-blue top and bottom bars; edge-to-edge posts on phones
  - [x] Sub-profiles under one login (manage in Settings, "Post as" on New post, shown on posts)
  - [ ] IntaSend payments — waiting on your IntaSend account keys
- [ ] Additional saved stages — voice comments/DMs, live streaming, global TV/radio, music, reels/tipping/polls/data saver/groups, AI images/videos, verified-source news, cinema/latest-first episode guides, CapCut templates/effects, optional auto-scroll, carrier-supported basic mode, 30-day Recently Deleted
- [x] Logo polish — original grey-circle artwork re-exported at 512px lossless quality
- [x] Stage 3 finishing pass — suggestions on Home/Explore, overlapping profile avatar/cover, theme save errors, private-post blocking and request authorization repaired; signed-in private-setting save/readback, follower list and theme reload checked
- [ ] Stage 3 final verification — request/cancel/approve/decline across two accounts still needs a second authorized test account
- [ ] Universal sharing — native photo/video file sharing and downloads, subject to device support and private-account permissions
- [x] Stage 2 — Safety & admin: roles (first account = admin), admin dashboard, post/account report queues with categories, restrictions/suspensions enforced in DB, mute, audit log, guidelines + privacy pages
- [ ] Stage 3 — Profiles & social: cover photo, location/website/interests, private accounts + follow requests, followers/following lists, suggested accounts, share profile, theme saved to account
- [ ] Stage 4 — Posts (video posts done): text-only/multi-photo/video posts, alt text, hashtags, mentions, edit posts, bookmarks, hide, share/copy link, comment replies/edit, pagination, rate limits
- [ ] Stage 5 — Notifications (in-app, read/unread, preferences)
- [ ] Stage 6 — Public channels: broadcast updates, emoji reactions, follower-only comments, moderation, avatar and overlapping cover-photo header
- [ ] Stage 7 — Stories (24h expiry with storage cleanup job)
- [x] Stage 8 — ATFUN AI assistant: real captions and follow-up conversation checked signed in; saved chats and Use caption opening New post verified
- [ ] Stage 9 — Messaging upgrade: attachments, read status, unread counts, search, delete
- [ ] Stage 10 — Discover search (users, channels, hashtags), onboarding interests
- [ ] Stage 11 — Account settings: change email/password, data export, deactivate/delete account
- [ ] Stage 12 — Business accounts, self-service sponsored campaigns, Premium; broad payment methods with requested automatic M-Pesa settlement (provider support and fees must be verified)

## Current external prototype
- [x] Preview the latest ATFUN v1.0.6 — Fullscreen Messages at `/prototype.html`, keeping its local browser data isolated and blocking external backend connections.
- [x] Preserve ATFUN 17.60.113.29 — Founder Account Login at `/prototype-17.60.113.29.html` as an isolated, preview-only reference; its separate local sign-in and browser-side founder check are not ATFUN accounts or production authorization. Native features ported from it will use existing ATFUN sign-in.

## Blocked / needs user
- Spec text was cut off at section 21 (internationalization & accessibility) — need the rest
- Payments (Premium, promotions): needs user to pick/confirm provider
- Live video/audio rooms, push notifications, video transcoding: need external services



## ATFUN v1.1.4 reference parity — active migration

The complete uploaded `ATFUN-v1.1.4-HOME-STORY-CIRCLES.html` has been reopened and inventoried. The source audit found 288 distinct extracted screen headings, 743 delegated action occurrences across 526 distinct action names, and 60 browser-storage key patterns. The detailed feature-family inventory and porting tracker is in `docs/ATFUN-v1.1.4-source-inventory.md`; the security/migration plan is in `docs/ATFUN-v1.1.4-migration.md`.

### Native source changes committed (latest build verified; live feature checks pending)

- [x] Profile post viewer: tapping any visible profile grid item opens a full-screen, vertically snapping viewer positioned at that post; swipe/scroll up advances to the next post and down returns to the previous post. Each item occupies a full-height snap page.
- [x] Profile grid immersive post viewer.
- [x] Stories rail with photo/video uploads, 24-hour database expiry, grouped multiple stories, next/previous navigation, owner view receipts, and viewer reactions.
- [x] Reels route with vertical snap feed, video filtering, immersive video autoplay, and desktop/mobile navigation.
- [x] Media upload validation: MIME allowlist, server-safe extension selection, and 50 MB cap for shared media uploads.
- [ ] Story replies, reshares, highlights, polls, quizzes, question stickers, pause/resume, and scheduled deletion of expired media.
- [ ] Reels feed tabs, creator/sound discovery, remix/duet, creator studio, publishing tools, and analytics.

**Verification gate:** Story migrations `0014_stories.sql` and `0015_story_engagement.sql` must be applied. The latest preview build passed on December 11, 2026; live story data, RLS, automated tests, and Android/desktop end-to-end behavior remain unverified. Do not mark the full v1.1.4 migration complete until the remaining feature families in the source inventory are ported or explicitly provider-gated and verified.

- [x] Security correction: saved account refresh tokens encrypted at rest with a non-extractable device key; account switching now uses asynchronous secure vault operations.
- [x] Upload correction: allowlisted media MIME types, generated safe extensions and upload-size limits; video paths with query strings remain recognized in the Reels feed.

- [x] Story replies and owner-visible reply counts, with sender/owner-only row access and suspended-account protection.

- [x] Direct-message reliability: surface query errors with retry and preserve unsent text when sending fails.

- [x] Reels discovery controls: For You, Following, Popular and Latest tabs plus creator/caption search with block/mute filtering.


- [x] Story owner management: added a delete control to the full-screen Story viewer, restricted to the owner; deletes the database row and attempts media-object cleanup. Committed in `2e0749e` (not yet build-verified).

- [x] Story video playback: added tap-to-pause and an explicit accessible pause/resume control to the full-screen viewer. Committed in `90fdc47` (not yet build-verified).

- [x] Mobile navigation and home layout updated to match the supplied screenshot: Menu + ATFUN logo + Search + Settings + Sign out header; seven labeled bottom tabs in the exact order Home, Reels, Create, Messages, ATFUN AI, Notifications, Profile; full-width mobile feed posts, media-first cards, dark navy post surfaces and emerald #22C55E bar borders. Reels remains available in the desktop sidebar. Commits `175b5e9`, `437fa79` and `f7fef4c` (not yet build-verified).


- [x] Screenshot review fixes committed: mobile header no longer truncates the ATFUN wordmark, repost is visually distinguished from external share, and Stories now expose the actual loading/query error and a retry control.
- [ ] Inspect the live Stories query error in the connected Supabase environment and apply/verify required migrations before marking Stories healthy.
- [x] Stories query resilience: removed reliance on the embedded `profiles!stories_user_id_fkey` join; fetch stories and owner profiles in separate queries to avoid relationship-cache errors. Commit `184606c` (not yet build-verified); this does not replace the required database migrations or fix a missing Stories table/policy.

### Additional source-parity features committed (not yet build-verified)
- [x] Saved posts/bookmarks: save and unsave feed posts, private Saved Posts page, owner-only RLS, visibility and suspension checks. Migration `0018_saved_posts.sql`.
- [x] Edit own post caption/text with an owner-only database update policy. Migration `0019_post_edit.sql`.
- [ ] Apply migrations `0018` and `0019` in Supabase; verify saved posts and edits with two accounts, private profiles, blocked accounts and suspended-account cases.

## More native feature batches

- [x] Saved posts: bookmark/unbookmark actions, private Saved Posts page, and row-level security that limits access to the owner and currently viewable posts. Migration `0018_saved_posts.sql`.
- [x] Post editing: authors can edit their own post caption/text; database update policy blocks other users and suspended accounts. Migration `0019_post_edit.sql`.
- [x] Groups & Communities foundation: create public/private communities, browse accessible spaces, join public communities, request private membership, leave/cancel requests, and approve requests as owner. Owner/member visibility and suspended-account controls are database-enforced. Migration `0020_communities.sql`.
- [ ] Extend communities with discussion posts, announcements, group events, role management and invitations; apply migrations `0018`–`0020` and verify multi-account RLS.
- [ ] Build/lint/test and Android visual verification remain outstanding; commits are source changes, not verified deployment.
- [x] Community discussion spaces: open a community, publish text discussions as an active member, view public discussions, and delete own posts or moderate as an owner/admin/moderator. Migration `0021_community_discussions.sql`.
- [ ] Community invitations, events, media attachments, announcements and richer role management remain open.
- [x] Persistent Story Highlights: owners can save a live story into a separate media object, name the highlight, display highlights on profiles, open image/video highlights, and remove them. Highlight media is independent of the original 24-hour Story and profile visibility follows the existing account access policy. Migration `0022_story_highlights.sql`.
- [ ] Apply migration `0022_story_highlights.sql` and verify private-profile visibility, media copy/delete permissions, and expiry of original stories.
- [x] Interactive Story stickers: owners can attach polls, quizzes (with a correct answer), and question prompts to active stories; viewers can vote, answer, and see their own recorded response. Responses are private to the respondent and story owner. Migration `0023_story_interactive_stickers.sql`.
- [ ] Apply migration `0023_story_interactive_stickers.sql`; verify poll/quiz/question flows and owner-only response visibility with multiple accounts.

- [x] Group messaging foundation: create named group chats, add existing members by username, list memberships, and send realtime group messages. Separate group tables and member-only RLS; migration `0024_group_messaging.sql`. Build and multi-account verification remain outstanding.


## Core social implementation batch — private feed controls
- [x] Added per-user post hiding without deleting or modifying the author's post. Hidden posts are excluded from the signed-in user's feed, including discovery fallback. Migration `0025_hidden_posts.sql` applies owner-only RLS and verifies that a user can hide only posts they are allowed to view.
- [x] Added a private Hidden Posts management screen with restore-to-feed controls and navigation links; migration `0025_hidden_posts.sql` must still be applied and verified with multiple accounts, private profiles, blocked users and suspended accounts.
- [ ] Build/lint/test and Android/desktop verification remain outstanding; source commits are not a verified deployment.


## Core social implementation batch — hashtag discovery
- [x] Hashtags in post captions are interactive links to Explore.
- [x] Explore accepts a hashtag search parameter and returns matching posts, while retaining existing people search and location filtering.
- [ ] Improve hashtag matching for punctuation/Unicode variants and add pagination/trending hashtag pages; verify search behavior against production Postgres data.
- [ ] Build, lint, automated tests and Android/desktop verification remain outstanding.


## Core social implementation batch — feed pagination and mentions
- [x] Home feed now loads posts in 25-item pages with an explicit Load more control, preserving followed-feed and discovery modes, hidden-post filtering, and blocked/muted-account filtering.
- [x] Post-caption @mentions are clickable links to the referenced ATFUN profile; hashtag links remain available.
- [ ] Add database-backed mention notifications, autocomplete when composing/editing captions, mention privacy controls, and stronger Unicode/username parsing.
- [ ] Verify pagination with large feeds, empty followed feeds, hidden posts, deleted posts and blocked/muted users; build/lint/test and Android/desktop checks remain outstanding.


## Core social implementation batch — mention autocomplete
- [x] The New Post composer now detects an @username being typed and offers up to six matching ATFUN profiles; selecting one inserts the exact username mention into the caption.
- [x] Suggestions are debounced and stale responses are ignored when the user changes the query.
- [ ] Persisted mention notifications, edit-caption autocomplete, privacy controls and notification preferences remain open. Build/lint, RLS and multi-account tests are still required.


## Story experience batch — timed photo progression
- [x] Photo Stories now advance automatically after five seconds, moving to the next Story in the current owner's sequence or closing the viewer at the end.
- [x] Added a pause/resume control for photo Stories; changing Stories resets the pause state. Video Stories retain their existing playback controls and advance on video end.
- [ ] Add a visible animated progress indicator, allow configurable duration, pause progression during interactive sticker/reply use, and verify on Android/iOS browsers. Build/lint and live Story migration checks remain outstanding.


## Social notifications batch — post mentions
- [x] Extended the existing notification activity RPC to include users tagged with @username in post captions. Events are deduplicated per post and recipient, respect post/profile row-level access, exclude self-mentions and blocked relationships, and reuse existing read/unread markers.
- [x] Notifications screen now labels these events as “mentioned you in a post”.
- [ ] Apply migration `0026_mention_notifications.sql` and verify mention delivery, private-profile visibility, duplicate tags, blocked accounts, and mark-read behaviour with two accounts. Build/lint/end-to-end checks remain outstanding.

- [x] Added the same @username autocomplete to the Edit Post dialog, matching the New Post composer (up to six profile suggestions, debounced lookup, exact username insertion).


## Social privacy batch — mention notification controls
- [x] Added a profile preference for who may trigger @mention notifications: everyone, people the member follows, or nobody. Existing accounts default to everyone.
- [x] Enforced the preference inside the SECURITY INVOKER notification activity function, not just in client UI; followers-only checks whether the author follows the mentioned member.
- [x] Corrected the PostgreSQL regex-match array alias in both mention notification migrations.
- [ ] Apply migrations `0026_mention_notifications.sql` and `0027_mention_privacy.sql` in order, then test all three choices with multiple accounts, including private profiles, blocked users and existing unread markers. Build/lint and Android checks remain outstanding.


## Group messaging batch — member and owner controls
- [x] Group creators can rename their group chats; database update permission is restricted to the creator. Migration `0028_group_management.sql`.
- [x] Added member directory with usernames and owner role labels, owner-only add/remove member controls, and self-service leave for regular members.
- [x] Group creators can delete their group and its messages; deletion follows the existing creator-only conversation policy and cascades to dependent rows.
- [ ] Apply migration `0028_group_management.sql`; verify owner/member permissions, group deletion, removal, leaving, and realtime membership refresh with multiple accounts. Build/lint and Android layout checks remain outstanding.


## Group messaging batch — read receipts
- [x] Added per-message, per-member read receipts with a database uniqueness constraint and RLS: members can view receipts, and each member can only record their own read state for messages in that group. Migration `0029_group_message_reads.sql`.
- [x] Group chats mark incoming messages read when opened and display the number of other members who have seen each message sent by the current user.
- [x] Receipt changes are delivered over Supabase Realtime; duplicate receipt attempts are ignored safely.
- [ ] Apply migration `0029_group_message_reads.sql`; test receipt privacy, group membership changes, multi-device races and realtime updates with multiple accounts. Build/lint and Android verification remain outstanding.


## Group messaging batch — emoji reactions
- [x] Added six supported emoji reactions to group messages (👍 ❤️ 😂 😮 😢 🎉), with per-member toggling, aggregate counts, and a visible indication when the current member reacted.
- [x] Added member-only read access, self-only reaction creation/removal, suspended-account protection, unique message/member/emoji constraint, and realtime publication. Migration `0030_group_message_reactions.sql`.
- [ ] Apply migration `0030_group_message_reactions.sql`; test reaction visibility, membership removal, duplicate/racing taps, and realtime updates with multiple accounts. Build/lint and Android checks remain outstanding.


## Group messaging batch — threaded replies
- [x] Added reply-to links for group messages, a quoted parent preview in the message bubble, and a reply composer banner with cancel action.
- [x] Database enforces that a reply target belongs to the same group conversation; deleting a parent clears the reply reference. Migration `0031_group_message_replies.sql`.
- [ ] Apply migration `0031_group_message_replies.sql`; test replies across members, parent deletion, realtime delivery and cross-group rejection. Build/lint and Android checks remain outstanding.


## Chats hub navigation
- [x] Renamed the mobile bottom-navigation destination from Messages to CHATS; desktop sidebar now says Chats.
- [x] Added a shared five-section Chats navigation: Messages, Private Groups, Public Groups, Public Channels, and Call. Added it to the Messages inbox, private group list, and community/public-group area.
- [x] Private Groups connects to existing private group conversations; Public Groups connects to the existing communities feature.
- [x] Added clearly labelled Public Channels and Calls destinations. These are honest placeholder screens, not falsely presented as working services: native public-channel discovery/broadcasts and voice/video calling still need implementation/provider setup.
- [ ] Implement public channels and calling workflows; refine Public Groups listing to distinguish public communities from private communities; verify navigation on Android and desktop.


## Public Groups destination
- [x] Added a dedicated Public Groups screen showing only communities whose visibility is public.
- [x] Added public group creation, join/leave actions, membership counts and links into the existing group detail/discussion routes.
- [x] Chats hub Public Groups tab now opens the public-only screen; private communities remain available through the broader Communities area.
- [ ] Test public/private visibility and membership RLS with multiple accounts; add search, filters and pagination after core verification.


## Chats navigation continuity
- [x] Kept the five Chats destinations visible within individual direct-message conversations and group-chat conversations, not only on their list screens.
- [ ] Verify compact five-column navigation and message composer/list sizing on narrow Android screens.


## Full-screen navigation destination layout
- [x] Navigation destinations now use a full-width app content area instead of the previous narrow desktop content column.
- [x] On mobile and desktop destination pages, show a bold back arrow at the top left, the current page title beside it, and the circular ATFUN logo at the top right.
- [x] Kept the compact original ATFUN home header on the Home feed; destination pages use the new title header.
- [ ] Verify every route, browser/device back behavior, sticky header interactions, and bottom navigation clearance on small Android screens.


## Group messaging batch — message deletion and moderation
- [x] Added per-message deletion for the sender and group owner; deletion removes the message from the shared conversation and the UI immediately removes the deleted item.
- [x] Added a database DELETE policy that permits the original sender to delete their own message and the group creator to moderate any message, while requiring active group membership.
- [ ] Apply migration `0032_group_message_deletion.sql`; verify sender-only deletion, owner moderation, non-member denial, cascading read/reaction cleanup, and realtime updates with multiple accounts. Build/lint and Android checks remain outstanding.

## Navigation destination colour themes
- [x] Chats destinations (Messages, Private Groups, Public Groups, Public Channels, Calls, and conversation screens) use a deep green background.
- [x] The expanded Home Menu panel uses a red background with a red border.
- [x] Notifications uses a dark-purple background.
- [x] ATFUN AI uses a futuristic dark interface backdrop with cyan/purple glow and a subtle grid.
- [ ] Verify contrast, content-card layering, and scrolling on Android and desktop; source change is committed but not build-verified.

## Group messaging batch — live typing indicators
- [x] Added ephemeral Supabase Realtime broadcast typing events in group chats; no message content or typing history is stored in the database.
- [x] Shows the usernames of active typers and automatically clears the indicator after typing stops or the user leaves the chat.
- [ ] Verify broadcast permissions/connectivity, multiple simultaneous typers, reconnect behaviour and Android layout; build and multi-account testing remain outstanding.

## Group messaging batch — message search
- [x] Added an in-chat search control to group conversations.
- [x] Search filters the currently loaded conversation messages as the user types, shows the match count, and reports when no messages match.
- [ ] Add server-side paginated search for very large conversations; current search covers the messages already loaded by the chat query.
- [ ] Verify keyboard/mobile usability and build output.

## Group chat list improvements
- [x] Group chat list now shows the latest available message preview, distinguishes messages sent by the signed-in user, displays the latest activity date, and sorts conversations by recent activity.
- [x] Recent-message lookup is bounded to 200 rows across the member's groups and refreshes every 30 seconds to avoid unbounded message-history downloads.
- [ ] Verify the preview query against the live group-message RLS policies and confirm the list refreshes correctly after sending and receiving messages. Build/lint and Android checks remain outstanding.

- [x] Group chat list now calculates per-member unread counts from recent group messages and the signed-in member's own read receipts; unread counts appear as badges and are capped visually at 99+.
- [ ] Unread badges currently cover the bounded recent-message window (up to 200 messages across the user's groups); validate against live RLS and consider a server-side unread-count function for exact totals at scale. Build/lint and multi-account verification remain outstanding.

## Story viewer polish — timed progress
- [x] Added a segmented progress indicator to the full-screen Story viewer; completed photo Stories fill their segment and the active photo segment animates over the five-second display interval.
- [x] The active photo segment pauses and resumes with the existing photo pause control.
- [x] Video segment progress follows actual video playback time and reaches completion when playback ends.
- [ ] Build/lint/test and Android verification remain outstanding; source changes are committed but not preview-verified.
- [x] Video Story progress follows actual playback position and pauses with playback.
- [x] Story timers pause while the browser tab/app is backgrounded; video playback resumes only if it was playing before the app was backgrounded.


## Reels format expansion
- [x] Reels discovery now includes every eligible post type: videos, photos and text-only posts, with the existing For You, Following, Popular, Latest and creator/caption search controls.
- [x] Immersive text posts receive a tall, centered presentation in the vertical Reels stream; photo posts use the same immersive media frame as video posts.
- [ ] Verify mixed-media ordering, private-account visibility, blocked/muted filtering, and mobile snap/scroll behaviour in the live app. Build/lint/test and preview verification remain outstanding.


## Home tab reliability repair
- [x] Fixed an invalid literal escaped newline in the native Home feed JSX that could prevent the route from compiling/rendering.
- [x] Added a visible Home heading and a refresh action that reloads the feed without navigating away; retry actions now explicitly handle asynchronous refetch calls.
- [ ] Confirm successful Lovable preview/build, live Supabase feed loading, pagination, empty states and refresh on Android and desktop. Source edits are committed but not yet runtime-verified.


## Visual cleanup — decorative geometry
- Removed decorative gradient blobs and grid-square background patterns from welcome/legal and ATFUN AI surfaces.
- Standardized bordered card surfaces to square corners and removed their decorative shadows; circular avatars and logos remain circular.
- Applied the same clean, square treatment to shared Card components, suggested-person tiles, and post cards.
- Visual confirmation in the live Lovable preview remains pending.


## Profile page improvements
- Reworked the profile header to follow the supplied social-profile reference, placing the account avatar on the right and profile statistics on the left.
- Added a mutual-followers preview row for profiles with shared connections.
- Added working Posts and Reels profile tabs; Reels filters the profile's own video posts and opens the selected tab's items in the immersive viewer.
- Reposts and tagged-post tabs remain unimplemented because the current app schema does not yet provide corresponding profile-post relationships.


## Reels immersive layout update
- Rebuilt the mobile Reels screen around the supplied reference: navy header with back/search/Sounds/autoscroll controls, edge-to-edge vertical media, creator identity overlay, mute control, playback progress, and a seven-action bottom bar (Like, Views, Comments, Repost, Share, Save, More).
- Removed the standard app header, desktop sidebar, and global bottom navigation while Reels is open so the Reel occupies the full viewport.
- Added vertical snap navigation and optional timed autoscroll; search is available from the header search control.
- Like, comments, share, save, hide/report, and own-post edit/delete use existing app actions. Repost publishing, persistent view counting, and selectable licensed audio tracks still require dedicated data/provider work and remain pending.
- GitHub Actions production build and automated tests passed on commit 0b870754aae842d9e92b5dcc4bfe27db658aef61. Repository-wide lint still reports existing Prettier formatting violations across the codebase; it is not a Reels build error.


## Reels parity continuation — December 9, 2026
- [x] Native Reels feed tabs: For You (engagement/recency), Following (own + followed accounts), Popular (likes), Latest (chronological).
- [x] Video tap-to-pause/resume affordance added without removing double-tap like or the FULL SCREEN/FIT SCREEN media framing control.
- [ ] Lovable preview, Android and multi-account privacy checks pending. The latest commits have no associated GitHub Actions run yet.

 
## Multi-photo publishing batch — December 9, 2026
- [x] Native multi-photo post composer supports up to 10 photos; one video remains supported separately.
- [x] Added post attachment metadata table with RLS and cascading deletion, plus carousel display in feed and Reels.
- [ ] Apply `0033_post_media.sql` and verify upload cleanup, RLS, carousel interactions, Lovable preview and Android/desktop layouts. No successful build/test run yet.


## Public channels
- Replaced the Public Channels placeholder with searchable channel discovery, unique handles, channel creation, follow/unfollow, owner-only text broadcasts, and follower-only comments.
- Added database row-level security for channel ownership, follows, broadcasts and comments. Apply migration `0039_public_channels.sql` before testing these features.
- Channel image/voice broadcasts, photo editing and realtime updates remain follow-up parity work.

## Public channel moderation — December 9, 2026
- [x] Comment authors can delete their own comments; channel owners can remove any comment on their channel.
- [x] The UI exposes delete controls only to the comment author or channel owner; the existing database DELETE policy independently enforces the same permissions.
- [ ] Verify author/owner/non-owner deletion with multiple accounts and realtime refresh after applying channel migrations `0039`–`0041`.


## Preview typecheck repair — December 11, 2026
- [x] Resolved preview compiler errors across the affected app screens; the latest build passed and the signed-in AI voice controls were verified without sending a message.
