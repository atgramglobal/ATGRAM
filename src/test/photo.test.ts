import { describe, expect, it } from "vitest";
import { validatePhoto } from "@/lib/photo";

describe("Photo upload validation", () => {
  it("accepts large photos without an application file-size cap", () => {
    expect(() => validatePhoto({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 })).not.toThrow();
    expect(() => validatePhoto({ type: "image/jpeg", size: 500 * 1024 * 1024 })).not.toThrow();
  });
  it("accepts supported photos but rejects executable or empty uploads", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"])
      expect(() => validatePhoto({ type, size: 100 })).not.toThrow();
    expect(() => validatePhoto({ type: "text/html", size: 100 })).toThrow();
    expect(() => validatePhoto({ type: "image/png", size: 0 })).toThrow();
  });
});
