import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "drizzle/migrations/0008_session1_presence_comments_trash.sql",
  "utf8",
);

describe("comment permissions migration", () => {
  it("soft-delete policy allows comment author or post owner", () => {
    expect(migration).toContain("Authors and post owners soft-delete comments");
    expect(migration).toMatch(
      /user_id = auth\.uid\(\) OR EXISTS \(SELECT 1 FROM public\.posts p WHERE p\.id = post_id AND p\.user_id = auth\.uid\(\)\)/,
    );
  });

  it("pin trigger restricts pinning to the post owner", () => {
    expect(migration).toContain("Only the post owner can pin a comment");
    expect(migration).toContain("Pinned comment must belong to this post");
  });

  it("reply trigger requires the parent comment to exist on the same post and not be deleted", () => {
    expect(migration).toContain("Invalid reply target");
    expect(migration).toMatch(/p\.post_id = NEW\.post_id AND p\.deleted_at IS NULL/);
  });

  it("trash retention purges comments only after 30 days", () => {
    expect(migration).toContain("purge_expired_comments");
    expect(migration).toContain("interval '30 days'");
  });

  it("comment likes are scoped to users who can view the post", () => {
    expect(migration).toContain("can_view_posts_of");
    expect(migration).toContain("CREATE TABLE public.comment_likes");
  });

  it("online presence respects the activity-status privacy toggle and blocks", () => {
    expect(migration).toContain("show_activity_status");
    expect(migration).toContain("interval '5 minutes'");
    expect(migration).toContain("is_blocked_between");
  });
});
