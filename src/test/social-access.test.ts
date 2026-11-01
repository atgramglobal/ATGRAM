import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(new URL("../../drizzle/migrations/0006_harden_private_follow_access.sql", import.meta.url), "utf8");

describe("Private-account authorization migration", () => {
  it("denies blocked members access even when they followed before the block", () => {
    const visibility = migration.split("REVOKE ALL ON FUNCTION public.can_view_posts_of")[0];
    expect(visibility).toContain("NOT public.is_blocked_between(auth.uid(), _owner)");
  });

  it("requires a private target when sending follow requests", () => {
    const policy = migration.split('CREATE POLICY "requests send own"')[1]?.split("CREATE OR REPLACE FUNCTION")[0];
    expect(policy).toContain("p.id = target_id AND p.is_private");
  });

  it("removes both directions of following when a block is created", () => {
    const trigger = migration.split("CREATE OR REPLACE FUNCTION public.remove_blocked_social_connections")[1];
    expect(trigger).toContain("follower_id = NEW.blocker_id AND following_id = NEW.blocked_id");
    expect(trigger).toContain("follower_id = NEW.blocked_id AND following_id = NEW.blocker_id");
    expect(trigger).toContain("AFTER INSERT ON public.blocks");
  });
});