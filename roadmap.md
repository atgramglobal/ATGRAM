# ATGRAM roadmap (master spec, staged)

## Done
- [ ] Repair pass — restore unfinished photo-description and profile-sharing controls; verify real signed-in flows and current errors
- [ ] Accessibility — generate editable photo alt text through AI Gateway and save it with posts
- [ ] Sharing — branded previews for public profile and post links without exposing private media
- [ ] Performance — reduce opening delays, redundant authentication requests and image weight; verify two-second loading feedback and signed-in navigation
- [x] Photo posts, likes, comments, follows, DMs (realtime), profiles, explore
- [x] Post reporting, account blocking (enforced in database)
- [x] Stage 1: purple/blue/magenta/teal rebrand, dark (default) + light + system theme, reduced motion, welcome "Connect. Create. Discover."

## Next stages (open)
- [x] Stage 2 — Safety & admin: roles (first account = admin), admin dashboard, post/account report queues with categories, restrictions/suspensions enforced in DB, mute, audit log, guidelines + privacy pages
- [ ] Stage 3 — Profiles & social: cover photo, location/website/interests, private accounts + follow requests, followers/following lists, suggested accounts, share profile, theme saved to account
- [ ] Stage 4 — Posts: text-only/multi-photo/video posts, alt text, hashtags, mentions, edit posts, bookmarks, hide, share/copy link, comment replies/edit, pagination, rate limits
- [ ] Stage 5 — Notifications (in-app, read/unread, preferences)
- [ ] Stage 6 — Channels (broadcast), admins, updates, follower stats
- [ ] Stage 7 — Stories (24h expiry with storage cleanup job)
- [ ] Stage 8 — ATGRAM AI assistant (Lovable AI, saved conversations)
- [ ] Stage 9 — Messaging upgrade: attachments, read status, unread counts, search, delete
- [ ] Stage 10 — Discover search (users, channels, hashtags), onboarding interests
- [ ] Stage 11 — Account settings: change email/password, data export, deactivate/delete account
- [ ] Stage 12 — Business accounts, sponsored campaigns, Premium (needs payment provider + Pro plan)

## Blocked / needs user
- Spec text was cut off at section 21 (internationalization & accessibility) — need the rest
- Payments (Premium, promotions): needs user to pick/confirm provider
- Live video/audio rooms, push notifications, video transcoding: need external services

