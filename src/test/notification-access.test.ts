import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("drizzle/migrations/0007_notification_activity.sql", "utf8");

describe("Notification authorization", () => {
  it("only permits a recipient to read and write their own read markers", () => {
    expect(sql).toContain("USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())");
  });
  it("only includes likes and comments on the recipient's own posts", () => {
    expect(sql.match(/WHERE p.user_id=auth.uid\(\)/g)).toHaveLength(2);
  });
  it("only includes incoming follows and requests", () => {
    expect(sql).toContain("WHERE f.following_id=auth.uid()");
    expect(sql).toContain("WHERE r.target_id=auth.uid()");
  });
  it("excludes activity by blocked accounts", () => {
    expect(sql).toContain("NOT public.is_blocked_between(auth.uid(),e.actor_id)");
  });
  it("uses the member's RLS visibility, not privileged table access", () => {
    expect(sql).toContain("SECURITY INVOKER");
    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.notification_activity() FROM PUBLIC, anon",
    );
  });
});
