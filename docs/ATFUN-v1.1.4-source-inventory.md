# ATFUN v1.1.4 source feature inventory

This inventory was checked against the uploaded `ATFUN-v1.1.4-HOME-STORY-CIRCLES.html` source (2,360,068 bytes; 10,740 lines; 91 script tags). The file contains 288 distinct extracted screen headings, 743 `data-a` action occurrences across 526 distinct action names, and 60 browser-storage key patterns. These are source inventory counts, not counts of production-ready features.

## Porting rule

Every user-facing screen, workflow, control, and meaningful action from the source must be mapped to a native ATFUN implementation or explicitly documented as unavailable pending a lawful provider, backend dependency, or security review. No feature should be silently dropped. The source file is a browser prototype: localStorage/IndexedDB, simulated service calls, local draft records, client-side founder checks, and mock payment/diagnostic states must not be mistaken for production services. Preserve the existing React/Supabase account system, data, access rules, and staff authorization.

## Feature families to preserve

### 1. Social network and profiles
- Feed, post publishing, photo/video/text posts, multi-media, captions, hashtags, mentions, music credit, location, sharing, downloads, edit/delete, reposts, saved posts, ranking/filter controls, activity counts.
- Explore people, creators, posts, hashtags, and trending content.
- Profile editing, avatar and cover tools/cropping, profile themes/layouts, profile music/intro, interests, creator storefront, follower/following lists, follow requests, blocking, muting, private profiles, sub-profiles, account directory and account switching.
- Profile post grid and immersive viewer, Story highlights, saved content and recently deleted/recovery.

### 2. Stories
- Photo, video and text stories; captions; 24-hour expiry; grouped story circles; segmented progress; previous/next; pause/resume; viewer receipts/list; reactions; replies; resharing; highlights.
- Interactive stickers: polls, quizzes, questions and other prompts.
- Owner controls for deletion and story management.

### 3. Reels and entertainment
- Vertical Reels feed; For You, Following, Popular and Latest discovery; creator search; sound discovery and trending audio.
- Playback controls, tap-to-pause, double-tap like, comments, save, repost, share, optional auto-scroll.
- Reels Creator Studio, cover frame selection, drafts, publishing tools and insights.
- Remix/Duet studio, music, LIVE TV and World Radio. Streaming/catalog playback requires lawful, supported providers and licensing.

### 4. Messaging and communication
- Direct messages and group chats; invitations; voice notes/messages; photos, video, attachments, shared links/files; reactions; read receipts; typing/presence.
- Conversation search, message forwarding, drafts, retry/outbox reliability, notification preferences, privacy controls and optional encryption workflows.
- Public channels/broadcasts and event discussion rooms.

### 5. Groups and communities
- Public and private groups, community pages, member roles, invitations and membership requests.
- Group rules/governance, announcements, polls, events, attendance, member contributions, activity and participation insights.
- Group files/media, voice and event discussion, moderation and temporary access restrictions.

### 6. Events and tickets
- Event discovery/categories, personal and hosted events, calendar and reminders, RSVP, guest management, capacity, ticket registration, QR check-in, event maps/directions, event memories/gallery, analytics and rescheduling.

### 7. Marketplace, services and business
- Shopping catalogue, product categories/search, seller registration and shops, product drafts, cart, orders/history, delivery/fulfilment and buyer/seller support.
- Services directory/listings, service requests, saved services, business pages, business identity and public business information.
- Advertising center, campaign drafts/planner and promotions. Real payment processing, ads delivery and transactions require provider credentials, server-side validation, verified webhooks, refunds/disputes and compliance.

### 8. Jobs, education and productivity
- Jobs/careers, opportunity listings, career readiness, applications, skills profiles and opportunity tracking.
- Learning paths, lessons, classrooms/courses, assignments, practice assessments/exams, study planner, learning records and certificate drafts.
- Digital office, projects/tasks, documents, Word/Excel/PowerPoint tools, invoices and collaboration workspaces.

### 9. Knowledge, utilities and global content
- Language and translation, dictionary, Bible/Qur'an and religious libraries, world data/statistics, weather, sports, news, games, music, radio and TV.
- News must be source-attributed; sports/weather/data must use reliable current providers; scripture and licensed media require vetted sources and appropriate permissions.

### 10. Support, safety, privacy and account controls
- Customer support/help center, support requests/tickets, FAQs, reports, appeals, account recovery and safety center.
- Moderation queue, moderator permissions, warnings/restrictions, suspended/blocked/muted account views, incident register and local case register.
- Account verification/identity center, privacy/consent, device/session security, trusted browser, emergency account protection, notification preferences, data export/deletion and backup/restore.
- Accessibility: high contrast, text size/spacing, underline links, large touch targets, reduced motion, screen shield, offline mode and data saver.

### 11. Platform operations and administration
- Founder/staff command centers, feature management/flags, premium entitlements, approved configuration changes, audit history, command history/queue, system health, runtime error recovery, integration inspector/readiness, backend health, deployment/launch gates, pre-release and production governance.
- Rebuild privileged actions using server-side staff roles, explicit authorization, audit logs and safe deployment controls. Never trust prototype browser-side founder flags.

## Porting and acceptance tracker

- [x] Source file reopened and feature families inventoried.
- [x] Existing production app audited at a high level; existing auth, profiles, feed, posts, comments, follows, DMs, notifications, presence, sub-profiles, moderation and AI are to be reused.
- [x] Native immersive profile post viewer committed.
- [x] Native Stories rail, media upload, 24-hour row expiry, multiple-story navigation, view receipts and reactions committed in source.
- [x] Native vertical Reels route and navigation committed in source.
- [x] Story owner controls: delete an owned Story from the full-screen viewer; remove its database row and attempt uploaded-media cleanup.
- [x] Video Story playback can be paused and resumed from the full-screen viewer.
- [ ] Complete remaining story interactions: share/re-share, highlights, interactive stickers, timed photo-story progression and detailed viewer lists.
- [x] Reels discovery tabs (For You, Following, Popular, Latest) and creator/caption search.
- [ ] Complete sound pages, remix/duet, creator studio, publishing and analytics.
- [x] Direct-message inbox conversation search across usernames, display names and latest message text, with clear-search and no-match states.
- [x] New Post composer: save caption/accessibility-description text drafts locally on the device, restore them when reopening the composer, and clear the composer and saved draft; selected media is intentionally not persisted.
- [ ] Port every remaining source feature family above; mark provider/licensing/security-gated features explicitly until available.
- [ ] Apply and verify all database migrations in the Lovable/Supabase project.
- [ ] Run build, lint, automated tests, RLS tests and Android/desktop end-to-end checks before declaring production readiness.

## Important status

A checked item means its source implementation has been committed to GitHub, not necessarily deployed or production-verified. No build or end-to-end test result is implied by this inventory. Story migrations `0014_stories.sql` and `0015_story_engagement.sql` must be applied through the project's database migration process before the new story functions are available against the live database.


## Additional app audit fixes

- [x] Saved account refresh tokens are now encrypted with AES-GCM using a non-extractable device key stored in IndexedDB; the previous plaintext localStorage format is migrated on read and is not retained if secure storage cannot be used.
- [x] Account switching, removal and sign-out now await the asynchronous encrypted vault operations.
- [x] Media upload helper now accepts only supported image/video MIME types, chooses the storage extension from the validated MIME type, and enforces a 50 MB ceiling.
- [x] New-post video selection rejects unsupported video MIME types before upload.
- [x] Reels and post cards recognize video paths with URL query/hash suffixes; immersive video cards autoplay muted and inline.
- [x] Story creation policy hardening rejects future-dated stories and limits expiry to 24 hours from database time; suspended accounts cannot react to stories.

**Security note:** Device-side encryption protects saved refresh tokens at rest from casual localStorage inspection. It is not a substitute for XSS prevention or server-side session controls; active same-origin script execution could still access a usable session.

- [x] Story replies: sender/owner-only visibility and active-story/private-profile authorization committed in migration `0017_story_replies.sql`.
- [x] Story deletion: owner-only UI action backed by the existing database ownership policy; media cleanup is attempted after row deletion.

- [x] Chat reliability correction: profile/message query failures now surface with retry; failed sends preserve the draft, duplicate sends are guarded, and self-messaging is disabled.

- [x] Story video pause/resume: full-screen video stories now have an explicit accessible pause/resume control and can also be toggled by tapping the video.

## Screenshot-matched mobile home shell

- [x] Mobile top bar uses the supplied layout: Menu toggle, ATFUN logo, Search, Settings and Sign out; the menu exposes secondary destinations, account switching and theme controls.
- [x] Seven fixed bottom tabs match the screenshot order exactly: Home, Reels, Create, Messages, ATFUN AI, Notifications and Profile.
- [x] Mobile feed uses the full viewport width; photo/video posts are media-first with the action row and likes before the author details, on a dark navy surface.
- [ ] Visual verification on Android at narrow and wide phone widths; confirm no header or bottom-tab overflow and verify all navigation destinations.


## Screenshot review corrections

- [x] Mobile header spacing tightened and the ATFUN wordmark no longer uses truncation on narrow phones.
- [x] Distinct in-app repost/share action now uses a repeat icon so it is not visually confused with external sharing.
- [x] Story rail now shows a loading state and the actual query error with a direct retry action, instead of the generic failure text.
- [ ] Diagnose and resolve the underlying live Stories query error after its actual PostgREST message is observed; confirm required story migrations and relationship metadata are applied in the connected Supabase project.
- [ ] Verify the screenshot corrections on a real Android device after Lovable sync.
- [x] Stories loading resilience: fetch story rows and owner profiles separately so a stale/missing PostgREST foreign-key relationship cache does not take down the entire Stories rail; the Stories table and RLS migrations are still required.

## Additional native social features

- [x] Saved posts/bookmarks: private per-user saved-post records, owner-only RLS, post-visibility and suspension checks, save/unsave action on feed cards, and a Saved Posts page that respects block/mute visibility. Migration `0018_saved_posts.sql` must be applied before the feature works against Supabase.
- [x] Post caption editing: owner-only edit dialog and database update policy; migration `0019_post_edit.sql` must be applied before edits are accepted by Supabase.
- [ ] Verify migrations `0018`–`0019` in the connected Supabase project and run build/lint/Android checks.


## Comment section improvements
- [x] Comment sheet shared across post surfaces with emerald styling, sorting, pinned comments, threaded replies, likes, editing, copy, emoji shortcuts, and owner moderation controls.
- [x] Comment sorting includes Newest, Top liked (highest like count first, newest breaks ties), and Oldest; pinned comments remain at the top.

## More native feature batches

- [x] Saved posts: bookmark/unbookmark actions, private Saved Posts page, and row-level security that limits access to the owner and currently viewable posts. Migration `0018_saved_posts.sql`.
- [x] Post editing: authors can edit their own post caption/text; database update policy blocks other users and suspended accounts. Migration `0019_post_edit.sql`.
- [x] Groups & Communities foundation: create public/private communities, browse accessible spaces, join public communities, request private membership, leave/cancel requests, and approve requests as owner. Owner/member visibility and suspended-account controls are database-enforced. Migration `0020_communities.sql`.
- [ ] Extend communities with discussion posts, announcements, group events, role management and invitations; apply migrations `0018`–`0020` and verify multi-account RLS.
- [ ] Build/lint/test and Android visual verification remain outstanding; commits are source changes, not verified deployment.
- [x] Community discussion spaces: open a community, publish text discussions as an active member, view public discussions, and delete own posts or moderate as an owner/admin/moderator. Migration `0021_community_discussions.sql`.
- [x] Persistent Story Highlights: owners can save a live story into a separate media object, name the highlight, display highlights on profiles, open image/video highlights, and remove them. Highlight media is independent of the original 24-hour Story and profile visibility follows the existing account access policy. Migration `0022_story_highlights.sql`.
- [ ] Apply migration `0022_story_highlights.sql` and verify private-profile visibility, media copy/delete permissions, and expiry of original stories.
- [x] Interactive Story stickers: owners can attach polls, quizzes (with a correct answer), and question prompts to active stories; viewers can vote, answer, and see their own recorded response. Responses are private to the respondent and story owner. Migration `0023_story_interactive_stickers.sql`.
- [ ] Apply migration `0023_story_interactive_stickers.sql`; verify poll/quiz/question flows and owner-only response visibility with multiple accounts.


## Group messaging batch
- [x] Create named group conversations and add existing ATFUN members by username.
- [x] List a user's groups and open a group chat.
- [x] Realtime group message delivery with member-only read/write policies; suspended accounts cannot send.
- [ ] Apply `0024_group_messaging.sql`; verify create/invite/leave/send/access isolation with multiple accounts. Member management UI, attachments, read receipts and group admin tools remain open.


## Core social implementation batch — private feed controls
- [x] Hide a post from the current user's feed without deleting the original post. Hidden-post records are private to their owner and protected by RLS; the feed filters hidden post IDs for both followed-post and discovery modes. Migration `0025_hidden_posts.sql`.
- [x] Private Hidden Posts management page with restore-to-feed controls.
- [ ] Apply migration `0025_hidden_posts.sql` and verify RLS/feed behavior with multiple accounts, private profiles, blocked users and suspended accounts.


## Core social implementation batch — hashtag discovery
- [x] Clickable hashtag links from post captions.
- [x] Hashtag-specific Explore results using caption search, with existing profile search and location discovery preserved.
- [ ] Trending hashtag directory, Unicode-aware matching, pagination and live DB verification remain open.


## Core social implementation batch — feed pagination and mentions
- [x] Paginated Home feed (25 posts per request) with Load more, preserving followed and discovery modes and per-user hidden/blocked/muted filtering.
- [x] Clickable @username mentions in captions route to profiles; clickable hashtag links route to Explore.
- [ ] Mention autocomplete, notification delivery, privacy rules and Unicode-aware parsing remain open.


## Core social implementation batch — mention autocomplete
- [x] Added debounced @username suggestions to the New Post caption composer, with selectable profile matches and insertion into the current caption.
- [ ] Mention notification delivery, editing support, privacy controls and production verification remain open.


## Story experience batch — timed photo progression
- [x] Photo Stories automatically advance after five seconds, with a pause/resume control; video Stories continue advancing on playback completion.
- [ ] Animated progress bar, configurable timing, interaction-aware pausing and mobile verification remain open.


## Social notifications batch — post mentions
- [x] Added @mention activity to the existing notification feed through a SECURITY INVOKER database function; it uses existing RLS visibility, excludes self and blocked actors, and creates one event per post/recipient.
- [x] Added a clear notification label for post mentions.
- [ ] Apply migration `0026_mention_notifications.sql` and verify the multi-account, privacy, blocked-user and read-state cases.

- [x] @mention autocomplete is available both when creating a post and when editing an existing post caption.


## Social privacy batch — mention notification controls
- [x] Added account-level mention notification preferences: everyone, people you follow, or nobody.
- [x] The notification database function enforces the preference server-side; default behaviour for existing profiles remains everyone.
- [ ] Apply migrations `0026_mention_notifications.sql` and `0027_mention_privacy.sql` in order and verify the privacy cases with multiple accounts.


## Group messaging batch — member and owner controls
- [x] Rename group chats with creator-only database authorization (migration `0028_group_management.sql`).
- [x] View group member usernames and roles; creators can add existing members and remove other members.
- [x] Members can leave groups; creators can delete the group conversation.
- [ ] Apply migration `0028_group_management.sql` and test membership isolation, creator privileges, removal/leave flows and cascading deletion with multiple accounts. Automated build and device testing remain outstanding.


## Group messaging batch — read receipts
- [x] Per-member read receipts for group messages with member-only visibility and self-only receipt insertion (migration `0029_group_message_reads.sql`).
- [x] Opening a group marks incoming messages as read; outgoing messages show how many other members have seen them.
- [x] Realtime receipt updates and duplicate-safe inserts.
- [ ] Apply migration `0029_group_message_reads.sql` and verify multi-account, multi-device, privacy and realtime behaviour. Build/device checks remain outstanding.


## Group messaging batch — emoji reactions
- [x] Six emoji reactions on group messages, toggle per member, reaction counts and own-reaction highlighting.
- [x] Database RLS limits reactions to group members, each member controls only their own reactions, suspended users are blocked, and duplicate reactions are constrained. Realtime publication included in migration `0030_group_message_reactions.sql`.
- [ ] Apply migration `0030_group_message_reactions.sql` and test privacy, concurrent taps and realtime behaviour. Build/device checks remain outstanding.


## Group messaging batch — threaded replies
- [x] Reply to a group message, preview the selected parent, cancel before sending, and display the parent excerpt with the reply.
- [x] Trigger rejects reply targets from another group conversation; parent deletion safely clears reply references. Migration `0031_group_message_replies.sql`.
- [ ] Apply migration `0031_group_message_replies.sql` and verify cross-group isolation, parent deletion and realtime. Build/device checks remain outstanding.


## Chats hub navigation
- [x] Bottom navigation now labels the destination CHATS; desktop navigation label is Chats.
- [x] Shared Chats section navigation provides Messages, Private Groups, Public Groups, Public Channels and Call across inbox, private group list and communities.
- [x] Existing private group chats and community groups are linked from the appropriate tabs.
- [x] Public Channels and Calls have explicit placeholder destinations; they are not yet active broadcast or calling services.
- [ ] Build native channel subscriptions/broadcasts/moderation and calling workflows after supported providers are selected. Separate public from private communities in the public-group listing; perform Android/desktop verification.


## Public Groups destination
- [x] Dedicated public-only group discovery, public group creation, join/leave controls, member counts and existing community discussion links.
- [x] Chats hub Public Groups tab now opens this public-only view; private communities are not listed here.
- [ ] Verify public/private access policies and membership operations with multiple accounts; search, filtering and pagination remain open.


## Chats navigation continuity
- [x] Added the shared Messages / Private Groups / Public Groups / Public Channels / Call navigation to both direct-message and group-chat detail screens.
- [ ] Verify narrow-screen layout and active-tab routing on Android and desktop.


## Full-screen navigation destination layout
- [x] Expanded authenticated destination content to full available width.
- [x] Added a bold top-left back arrow, adjacent destination title, and circular ATFUN logo at top right on mobile and desktop.
- [x] Home retains its compact branded header; navigation destinations receive the title/back header.
- [ ] Route-by-route responsive and device verification remains outstanding.


## Reels discovery and playback batch — December 9, 2026
- [x] Added For You, Following, Popular and Latest feed modes to the native Reels route.
- [x] Following mode includes own posts and followed creators; block/mute filtering remains applied.
- [x] Added a simple engagement/recency score for For You, like-count ranking for Popular, and newest-first Latest ordering.
- [x] Added video tap-to-pause/resume with a visible playback affordance; double-tap like and FULL SCREEN/FIT SCREEN remain available.
- [ ] Validate private-profile visibility, blocked/muted filtering, ranking, playback and vertical snap behaviour with multiple accounts in Lovable preview. No workflow run has yet verified these commits.


## Multi-photo publishing batch — December 9, 2026
- [x] New-post composer accepts up to 10 photos in one post or one supported video; video selections cannot be mixed with other media.
- [x] Multi-photo uploads are stored in the authenticated user's existing private media bucket and linked to the post through `post_media`.
- [x] Added owner-controlled insert/delete and authenticated post-visible read policies for attachment metadata; post deletion cascades attachment rows.
- [x] Feed/Reels PostCard reads attachment metadata, creates signed media URLs, and provides next/previous carousel controls.
- [ ] Apply migration `0033_post_media.sql` in the project's database migration process; verify RLS, cleanup, carousel and multi-account visibility. Build/lint/preview checks are pending.

- [x] Multi-photo posts: native composer accepts up to 10 photos or one video; media paths are stored in the `post_media` table with owner-only insert/delete policies and post-visibility-based reads. Migration `0033_post_media.sql`.
- [x] Persistent repost/undo: new `post_reposts` table, unique per-user/post key, RLS for own repost management, and repost controls on feed cards and immersive Reels. Migration `0034_post_reposts.sql`.
- [ ] Apply migrations `0033`–`0034`, verify RLS and storage access, and complete build/lint/browser testing before treating these features as live.


## Shared comments presentation batch — December 9, 2026
- [x] Replaced the compact inline comment list with one shared emerald-green comments sheet styled after the supplied ATFUN prototype.
- [x] The sheet uses a rounded top edge and grab handle, comment count, newest/oldest sorting, profile avatars, author/time row, threaded reply indentation, and pinned-comment marker.
- [x] Added a fixed bottom composer with reply context, 5,000-character counter, and safe-area spacing; comment likes, replies, pinning, soft-delete and restore actions remain available.
- [x] Applied the same sheet to standard feed posts and immersive Reels through the shared PostCard component.
- [ ] Verify opening/closing, keyboard behaviour, scrolling, safe-area spacing and comment actions on Android/Lovable preview; database migration/RLS and multi-account checks remain separate.


## Shared comments interaction batch — December 9, 2026
- [x] Edit an authenticated user's own comment from its options menu; update is scoped to the comment ID and author ID.
- [x] Copy comment text using the device clipboard.
- [x] Collapse and expand reply threads independently per parent comment.
- [x] Added quick-insert emoji buttons to the comment/reply composer; retained the 5,000-character limit.
- [x] Consolidated comment deletion and pin/unpin actions into the comment options menu.
- [ ] Verify edit/delete permissions, clipboard behaviour, nested replies, keyboard layout and accessibility on Android with multiple accounts.

- [x] Comment text renders tappable hashtag links to Explore and @mention links to member profiles, matching the prototype's interactive comment text.

- [x] Comment composer @mention autocomplete searches member usernames, offers up to six matches, inserts the selected username, and clears suggestions when the composer context resets.

- [x] Comment sheet supports local search across comment text and member usernames, including matching replies, without changing the selected sort order.

- [x] Prototype-style post/Reel share sheet: prepares available media, opens the device share menu, downloads media, copies a deep link to the selected post/Reel, and sends the link privately to a searchable ATFUN account list. Shared links open the matching feed item; media is attached only through the device share sheet.
- [x] Profile sharing opens the actual ATFUN profile route for any member, rather than attempting to publish a share record owned by the profile being viewed.
- [x] Profile sharing uses the selected member's `/u/:username` route; it does not attempt to create a public-share record owned by another member.

- [x] Profile share sheet now matches the post/Reel sharing pattern with device sharing, copyable profile deep links, and searchable private ATFUN message recipients.
- [x] Profile share sheet offers native app sharing, copy-profile-link, and private delivery to a searchable ATFUN account list; profile links open the selected member's `/u/:username` page.

- [x] Profile sharing includes the prototype actions: Share to apps, Copy profile link, Copy username, Download profile card (print/save as PDF), and Send in ATFUN to a searchable account list.
- [x] Profile actions also expose copy-profile-link and download-profile-card controls from the profile options menu.


## Prototype menu replacement — December 9, 2026
- [x] Replaced the native drawer's independent Home/Reels/Create/Messages/AI/Explore/Saved/Groups/Channels/Call/Settings list with the prototype's exact 18 primary menu entries and the two original More app tools.
- [x] Restored the prototype's full-screen red menu panel, green Menu header, searchable four-column circular icon grid, translucent circular icon treatment, uppercase white labels, and scrollable content area.
- [x] Preserved the prototype's founder-only visibility rule for Founder Command Center.
- [x] Added native destinations for all 18 menu entries and both More app tools. Communities and Founder link to their existing native routes.
- [ ] The remaining menu sections currently open clearly labelled native feature landing pages; their full prototype workflows still need to be ported and verified individually.
- [ ] Verify menu rendering, search, founder visibility and all destinations on Android/Lovable preview.
