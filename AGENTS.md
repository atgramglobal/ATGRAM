<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Reuse the QueryClient's validated auth-user query for route gates and profile reads; clear caches on sign-out and enforce authorization through RLS, avoiding repeated identity requests on navigation.
- Keep the two-second loading-feedback threshold in the shared performance module; never pretend pending network work has completed.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate, wrapped in `AppShell`); data is read directly with the browser client under RLS — keeps the app simple with per-user security in the database.
- Uploaded images go in the private `media` bucket under `<userId>/...`; tables store the path and the UI resolves it with `useMediaUrl` (signed URLs) — public buckets are blocked in this workspace.
- Staff permissions come from `user_roles` via `has_role`/`is_staff` security-definer functions used in RLS; suspensions live in `account_restrictions` and are enforced by `is_suspended` in insert policies — never trust the UI for permissions.
- The master spec is staged in `roadmap.md`; finish and tick one stage at a time.
- Prepare photos in the browser before upload and AI analysis; store editable alt text on posts, keeping AI credentials and prompts inside authenticated server functions.
- Public share pages expose only owner-published metadata and the bundled brand image, never signed private-media URLs.
- Social suggestions share one component across Feed and Explore; refresh profile, people and post queries after follow changes to keep navigation consistent.
- Theme changes reuse the validated auth query and report account-write failures rather than silently implying cross-device persistence.
- Keep browser queries under RLS; when a relation is absent from generated types, isolate a local type boundary rather than changing authorization, so schema gaps do not weaken access controls.
- Account activity is derived by the security-invoker notification_activity function with recipient-owned read markers; use a shared query so bell counts and the activity page stay consistent without fabricating events.
- Text-only posts use post_type='text' with an empty media path; shared text rendering handles feed, previews and grids without requesting private media URLs.
- Keep externally-authored standalone ATFUN HTML under a preview-only path with isolated browser storage; port features into the native app using existing ATFUN sign-in and server-validated roles because prototype sessions and founder checks are client-side.
