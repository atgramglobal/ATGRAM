import { describe, expect, it } from "vitest";
import { sharePreviewImage } from "@/lib/share-preview";

describe("Branded public preview image", () => {
  it("uses the same public logo image as the share page", () => {
    expect(sharePreviewImage("https://atfun.example/share/123")).toBe(
      "https://atfun.example/atfun-share.jpg",
    );
  });
  it("does not publish a local or non-HTTPS image address", () => {
    expect(sharePreviewImage("http://localhost:8080/share/123")).toBeNull();
  });
});
