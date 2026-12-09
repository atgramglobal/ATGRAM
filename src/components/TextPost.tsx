import { useState } from "react";
import { cn } from "@/lib/utils";
import { canUseTextBackground, TEXT_BACKGROUNDS, type TextBackground } from "@/lib/text-post";
import { Button } from "./ui/button";

export function TextPost({
  text,
  background,
  compact = false,
  preview = false,
}: {
  text: string;
  background?: string | null | undefined;
  compact?: boolean;
  preview?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const colored =
    background &&
    TEXT_BACKGROUNDS.includes(background as TextBackground) &&
    canUseTextBackground(text);
  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden",
        compact ? "flex aspect-square items-center justify-center p-2" : "p-5",
        colored && "text-on-brand",
        colored && `text-background-${background}`,
        !colored && "bg-card text-card-foreground",
        colored && !compact && "flex min-h-72 items-center justify-center text-center",
      )}
    >
      <div className="min-w-0 w-full">
        <p
          className={cn(
            "whitespace-pre-wrap [overflow-wrap:anywhere]",
            compact
              ? "line-clamp-4 text-xs font-bold"
              : colored
                ? "text-2xl font-extrabold"
                : "text-base leading-relaxed",
            !compact && !colored && !expanded && !preview && "line-clamp-3",
          )}
        >
          {text || "…"}
        </p>
        {!compact && !colored && !preview && (text.length > 150 || text.split("\n").length > 3) && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 px-0 text-primary"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "See less" : "See more"}
          </Button>
        )}
      </div>
    </div>
  );
}
