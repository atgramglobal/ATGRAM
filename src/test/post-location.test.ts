import { describe, expect, it } from "vitest";
import { normalizePostLocation } from "@/lib/post-location";

describe("Post locations", () => {
  it("keeps the creator's place name without requiring device location", () => {
    expect(normalizePostLocation("  Nairobi,   Kenya ")).toBe("Nairobi, Kenya");
    expect(normalizePostLocation("Diani Beach")).toBe("Diani Beach");
  });
  it("discards empty or oversized place filters", () => {
    expect(normalizePostLocation(" ")).toBeUndefined();
    expect(normalizePostLocation("x".repeat(121))).toBeUndefined();
    expect(normalizePostLocation("x".repeat(120))).toHaveLength(120);
  });
});
