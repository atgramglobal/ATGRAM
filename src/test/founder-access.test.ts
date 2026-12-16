import { describe, expect, it } from "vitest";
import { FOUNDER_PROFILE_IDS, isFounderProfile } from "@/lib/founder-access";

describe("founder access", () => {
  it("allows the two approved permanent profile IDs", () => {
    expect(isFounderProfile("b0240f57-ed4c-461b-87aa-2f13304d9b01")).toBe(true);
    expect(isFounderProfile("616d6da3-b8d5-4a92-9ad9-766d9ed3999b")).toBe(true);
  });

  it("does not grant access based on usernames or unknown IDs", () => {
    expect(isFounderProfile("ezrashamwama")).toBe(false);
    expect(isFounderProfile("atgram")).toBe(false);
    expect(isFounderProfile("00000000-0000-0000-0000-000000000000")).toBe(false);
    expect(isFounderProfile(null)).toBe(false);
    expect(isFounderProfile(undefined)).toBe(false);
  });

  it("keeps exactly two approved founder IDs", () => {
    expect(FOUNDER_PROFILE_IDS).toHaveLength(2);
  });
});
