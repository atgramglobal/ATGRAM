/** Stable founder allowlist. Use immutable profile UUIDs, never usernames. */
export const FOUNDER_PROFILE_IDS = [
  "b0240f57-ed4c-461b-87aa-2f13304d9b01", // @ezrashamwama
  "616d6da3-b8d5-4a92-9ad9-766d9ed3999b", // @atgram
] as const;

const founderProfileIdSet: ReadonlySet<string> = new Set(FOUNDER_PROFILE_IDS);

export function isFounderProfile(profileId: string | null | undefined): boolean {
  return typeof profileId === "string" && founderProfileIdSet.has(profileId);
}
