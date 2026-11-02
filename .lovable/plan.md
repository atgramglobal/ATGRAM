# ATGRAM — first build session

Continue the agreed build order without removing any saved feature from the roadmap.

## This session
1. **Green outlines:** change rectangular borders to the chosen emerald green (#22C55E), identical in light and dark mode. Preserve the original logo and brand colors elsewhere.
2. **Bottom navigation:** show icons and readable labels for Home, Explore, Create, Messages, ATGRAM AI, Notifications and Profile. Place Messages immediately before ATGRAM AI. Use a golden notification bell and fit all seven items on small screens.
3. **Notifications:** make the bell open real account activity, with unread counts and mark-as-read controls. Cover likes, comments/replies, follows and follow requests; do not invent activity or show news alerts before news is built.
4. **Online indicators:** show a small green dot on avatars in profiles, posts, comments, inbox and chats only when genuine live activity is known. Add an Activity Status privacy control.
5. **Comments:** add likes, threaded replies and a favorite pinned comment controlled by the post owner. Let comment authors and post owners remove comments. Deleted comments go into Recently Deleted rather than being immediately destroyed, with restore and permanent-delete controls and the requested 30-day retention.
6. **Media sharing:** add native photo sharing and downloads to existing photo posts, with copy-link and supported sharing shortcuts as fallbacks. Preserve private-account access rules. Video sharing will use the same controls when video posts are built; available destination apps depend on the device.

## Technical details
- Reuse the existing AppShell, UserAvatar, design controls, private media storage and validated account query.
- Add database-enforced permissions for comment replies, likes, pinning, deletion and notifications. Notifications are readable only by their recipient, with visibility checked against blocks and private posts.
- Keep live subscriptions inside effects with cleanup and unique change-subscription names. Activity visibility must be enforced beyond the interface.
- Handle deleted parent comments without losing other members’ replies. Recovery and expiration must use database-authoritative timestamps, with scheduled cleanup for expired items.
- Add focused tests for comment ownership, pin permissions, activity privacy, notification ownership and 30-day recovery limits.

## Verification
Check the actual signed-in flows for sharing, notifications, replying, liking, pinning and restoring comments. Check navigation and green borders on narrow and desktop screens in both themes. Use two authorized accounts for cross-account privacy tests when available; report any unavailable checks honestly.

## Following sessions
Continue with account switching and sub-profiles, followed by the remaining saved stages. Payments still require an approved payment service and merchant setup; carrier-free data and licensed entertainment require provider agreements. No payment, free-data or streaming availability will be claimed before it actually works.