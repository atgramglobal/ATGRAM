import { describe, expect, it } from "vitest";
import { canUseTextBackground, validateTextPost } from "@/lib/text-post";

describe("Text-only posts", () => {
  it("allows a post without media when it has text", () => {
    expect(validateTextPost("  Hello ATFUN  ", null)).toEqual({
      caption: "Hello ATFUN",
      bg_gradient: null,
    });
    expect(() => validateTextPost("   ", null)).toThrow();
  });
  it("only allows colorful backgrounds below 150 characters", () => {
    expect(canUseTextBackground("a".repeat(149))).toBe(true);
    expect(canUseTextBackground("a".repeat(150))).toBe(false);
    expect(() => validateTextPost("a".repeat(150), "purple")).toThrow();
    expect(validateTextPost("a".repeat(149), "emerald").bg_gradient).toBe("emerald");
  });
  it("limits text posts to 2200 characters", () => {
    expect(() => validateTextPost("a".repeat(2200), null)).not.toThrow();
    expect(() => validateTextPost("a".repeat(2201), null)).toThrow();
  });
});
