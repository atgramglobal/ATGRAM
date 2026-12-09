import { useEffect, useState } from "react";
import { LoaderCircle, RotateCw } from "lucide-react";
import { LOADING_FEEDBACK_MS } from "@/lib/performance";
import { Button } from "@/components/ui/button";

export function LoadingFeedback({ retry }: { retry?: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), LOADING_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-48 flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <LoaderCircle aria-hidden="true" className="h-6 w-6 motion-safe:animate-spin" />
      <p>{slow ? "Your connection is taking longer. Still connecting…" : "Loading…"}</p>
      {slow && retry && (
        <Button variant="outline" onClick={retry}>
          <RotateCw className="h-4 w-4" /> Try again
        </Button>
      )}
    </div>
  );
}
