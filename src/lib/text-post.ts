export const TEXT_BACKGROUNDS = ["purple", "blue", "emerald", "sunset"] as const;
export type TextBackground = (typeof TEXT_BACKGROUNDS)[number];

export function canUseTextBackground(text: string) {
  return text.trim().length > 0 && Array.from(text.trim()).length < 150;
}

export function validateTextPost(text: string, background: string | null) {
  const caption = text.trim();
  if (!caption) throw new Error("Write something before sharing.");
  if (Array.from(caption).length > 2200)
    throw new Error("Text posts must be 2,200 characters or fewer.");
  if (
    background &&
    (!TEXT_BACKGROUNDS.includes(background as TextBackground) || !canUseTextBackground(caption))
  ) {
    throw new Error("Colorful backgrounds are available for updates under 150 characters.");
  }
  return { caption, bg_gradient: background };
}
