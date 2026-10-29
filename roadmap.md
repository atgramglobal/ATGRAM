# ATGRAM roadmap (master spec, staged)

## Done
- [x] Repair pass — restored photo-description and profile-sharing controls; real signed-in flows passed and the preview compiles
- [x] Accessibility — real AI Gateway photo descriptions, editable and saved on posts; generated and manually edited descriptions checked with a signed-in account
- [x] Sharing — owner-approved public metadata plus grey-circle brand image; signed-out profile/post pages checked and deleted-post links become unavailable
- [x] Performance — cached identity, compressed photo preparation and smaller welcome images; signed-in feed measured at 1.0–1.2 seconds locally (connection-dependent, not guaranteed)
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

