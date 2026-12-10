export const REEL_EFFECTS = [
  { id: "none", name: "Original", description: "Keep the original look.", filter: "none" },
  {
    id: "vivid",
    name: "Vivid",
    description: "Bright colour and crisp contrast.",
    filter: "saturate(1.45) contrast(1.08)",
  },
  {
    id: "warm",
    name: "Golden",
    description: "Warm sunset tones.",
    filter: "sepia(0.18) saturate(1.2) hue-rotate(-8deg)",
  },
  {
    id: "cool",
    name: "Cool",
    description: "Cool cinematic blue tones.",
    filter: "saturate(0.9) hue-rotate(12deg) contrast(1.08)",
  },
  {
    id: "mono",
    name: "B&W",
    description: "Classic black and white.",
    filter: "grayscale(1) contrast(1.12)",
  },
  {
    id: "soft",
    name: "Soft glow",
    description: "A softer, brighter finish.",
    filter: "brightness(1.08) saturate(0.85)",
  },
  {
    id: "dramatic",
    name: "Dramatic",
    description: "Deeper shadows and contrast.",
    filter: "contrast(1.28) saturate(1.18) brightness(0.94)",
  },
  {
    id: "fade",
    name: "Vintage",
    description: "A gentle faded film look.",
    filter: "sepia(0.25) saturate(0.78) contrast(0.9) brightness(1.06)",
  },
] as const;

export type ReelEffectId = (typeof REEL_EFFECTS)[number]["id"];

export function getReelEffect(id: string | null | undefined) {
  return REEL_EFFECTS.find((effect) => effect.id === id) ?? REEL_EFFECTS[0];
}
