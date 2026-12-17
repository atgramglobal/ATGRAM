import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

function createTestRouter() {
  return createRouter({ routeTree, context: { queryClient: new QueryClient() } });
}

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const matches = createTestRouter().matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("registers every public destination", () => {
    const router = createTestRouter();
    const destinations = [
      "/",
      "/auth",
      "/guidelines",
      "/privacy",
      "/reset-password",
      "/share/test-share-id",
    ];

    for (const destination of destinations) {
      const matches = router.matchRoutes(destination);
      expect(matches.at(-1)?.routeId, `Expected ${destination} to be registered`).not.toBe(
        rootRouteId,
      );
    }
  });

  it("registers every authenticated navigation destination", () => {
    const router = createTestRouter();
    const destinations = [
      "/feed",
      "/reels",
      "/new",
      "/inbox",
      "/ai/",
      "/notifications",
      "/explore",
      "/settings",
      "/admin",
      "/channels",
      "/calls",
      "/groups",
      "/group-chat/test-group-id",
      "/saved",
      "/hidden",
      "/chat/test-user-id",
      "/u/test-user",
      "/ai/test-thread-id",
    ];

    for (const destination of destinations) {
      const matches = router.matchRoutes(destination);
      expect(matches.at(-1)?.routeId, `Expected ${destination} to be registered`).not.toBe(
        rootRouteId,
      );
    }
  });

  it("does not register retired communities pages", () => {
    const router = createTestRouter();
    for (const destination of [
      "/communities",
      "/public-groups",
      "/communities/test-community-id",
    ]) {
      const matches = router.matchRoutes(destination);
      expect(matches.at(-1)?.routeId, `Expected ${destination} to be retired`).toBe(
        rootRouteId,
      );
    }
  });
});
