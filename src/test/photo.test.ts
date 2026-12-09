import { describe, expect, it } from "vitest";
import { validatePhoto } from "@/lib/photo";

describe("Photo upload validation", () => {
  it("rejects files over the existing 10MB limit", () => {
    expect(() => validatePhoto({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 })).toThrow();
    expect(() => validatePhoto({ type: "image/jpeg", size: 10 * 1024 * 1024 })).not.toThrow();
  });
  it("accepts supported photos but rejects executable or empty uploads", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"])
      expect(() => validatePhoto({ type, size: 100 })).not.toThrow();
    expect(() => validatePhoto({ type: "text/html", size: 100 })).toThrow();
    expect(() => validatePhoto({ type: "image/png", size: 0 })).toThrow();
  });
});
