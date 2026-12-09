import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_FRESH_MS, LOADING_FEEDBACK_MS } from "@/lib/performance";

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser } } }));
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
    getUser.mockResolvedValue({ data: { user: { id: "test-user" } }, error: null });
    const client = new QueryClient();
    await client.fetchQuery(authUserQuery);
    await client.fetchQuery(authUserQuery);
    expect(getUser).toHaveBeenCalledTimes(1);
    client.clear();
  });

  it("revalidates expired identity and never reuses it after cache clearing", async () => {
    vi.useFakeTimers();
    getUser.mockResolvedValue({ data: { user: { id: "test-user" } }, error: null });
    const client = new QueryClient();
    await client.fetchQuery(authUserQuery);
    vi.advanceTimersByTime(AUTH_FRESH_MS + 1);
    await client.fetchQuery(authUserQuery);
    expect(getUser).toHaveBeenCalledTimes(2);
    client.clear();
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await client.fetchQuery(authUserQuery)).toBeNull();
    expect(getUser).toHaveBeenCalledTimes(3);
    client.clear();
  });
});
