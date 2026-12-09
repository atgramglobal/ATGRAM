export function normalizePostLocation(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const location = value.trim().replace(/\s+/g, " ");
  return location && Array.from(location).length <= 120 ? location : undefined;
}
