import { BadgeCheck } from "lucide-react";

export function VerifiedBadge({
  verified,
  size = 16,
}: {
  verified?: boolean | null | undefined;
  size?: number;
}) {
  if (!verified) return null;
  return (
    <BadgeCheck
      aria-label="Verified account"
      role="img"
      className="shrink-0 fill-verified text-background"
      style={{ width: size, height: size }}
    />
  );
}
