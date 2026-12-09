import { beforeEach, describe, expect, it, vi } from "vitest";

const { update, eq } = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ update }) } }));
import { saveTheme } from "@/components/ThemeToggle";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  update.mockReturnValue({ eq });
  eq.mockResolvedValue({ error: null });
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false })),
  );
});

describe("Account theme preference", () => {
  it("saves the selected light theme to the signed-in account", async () => {
    await saveTheme("light", "member-id");
    expect(update).toHaveBeenCalledWith({ theme_preference: "light" });
    expect(eq).toHaveBeenCalledWith("id", "member-id");
    expect(localStorage.getItem("atfun-theme")).toBe("light");
  });

  it("surfaces account-save failures instead of claiming theme synchronization", async () => {
    eq.mockResolvedValue({ error: new Error("Network unavailable") });
    await expect(saveTheme("dark", "member-id")).rejects.toThrow("Network unavailable");
  });

  it("keeps signed-out theme choices on the device without writing an account", async () => {
    await saveTheme("system");
    expect(update).not.toHaveBeenCalled();
    expect(localStorage.getItem("atfun-theme")).toBe("system");
  });
});
