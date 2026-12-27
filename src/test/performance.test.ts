import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_FRESH_MS, LOADING_FEEDBACK_MS } from "@/lib/performance";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession } } }));
import { authUserQuery } from "@/lib/auth-query";

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("Opening performance", () => {
  it("switches to slow-connection feedback after the user's two-second target", () => {
    expect(LOADING_FEEDBACK_MS).toBe(2000);
  });

  it("reuses a validated user across rapid page openings without another request", async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: "test-user" } } }, error: null });
    const client = new QueryClient();
    await client.fetchQuery(authUserQuery);
    await client.fetchQuery(authUserQuery);
    expect(getSession).toHaveBeenCalledTimes(1);
    client.clear();
  });

  it("revalidates expired identity and never reuses it after cache clearing", async () => {
    vi.useFakeTimers();
    getSession.mockResolvedValue({ data: { session: { user: { id: "test-user" } } }, error: null });
    const client = new QueryClient();
    await client.fetchQuery(authUserQuery);
    vi.advanceTimersByTime(AUTH_FRESH_MS + 1);
    await client.fetchQuery(authUserQuery);
    expect(getSession).toHaveBeenCalledTimes(2);
    client.clear();
    getSession.mockResolvedValue({ data: { session: null }, error: null });
    expect(await client.fetchQuery(authUserQuery)).toBeNull();
    expect(getSession).toHaveBeenCalledTimes(3);
    client.clear();
  });
});
