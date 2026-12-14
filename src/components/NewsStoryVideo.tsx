import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// The exact Sawyer look selected by the ATFUN owner in the HeyGen avatar picker.
const SAWYER_PORTRAIT_URL =
  "https://files2.heygen.ai/avatar/v3/d053c86337324512bef7ad909eb8a45b/half/2.2/raw_preview_image.webp?Expires=1797811200&Signature=F~Me8f1BXaBQW5McLgYSWXD227RerVMGqEsP5YquDI8ysXsZH9LkZ9DEdsn1P-8N2e0EVKlKzuGxaisS~IKFye~rnG7cSyMfOENGidAUG7ZQJ6MOxSxeVmnkqWIak0vSXj84k2HWbU8BoMd9cLg871kd6wTqWfKOX7JZQpgb9E5H93G--Mb0nndTYf5oDv6F9z48LylKQmsJe2U0m3rfY3rqgFDkVMfuYeMwXLlV3QVk5lWHsyZblrMdf8OE5t1VFYXG33y0LGM~xiXzi6kfQY0t5dIj66oqae0-L25YfTg~xLj2K7WTfPNLFSXns~Nmm3pQ3n~j5y2qKmpkLE5zfQ__&Key-Pair-Id=K3H8X2ML80PLF9";

type NewsStoryVideoProps = {
  sourceUrl?: string | null;
  headline: string;
};

export function NewsStoryVideo({ sourceUrl, headline }: NewsStoryVideoProps) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(sourceUrl));
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setVideoUrl(null);
    if (!sourceUrl) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void (async () => {
      try {
        const db = supabase as any;
        const { data, error } = await db
          .from("news_presenter_videos")
          .select("storage_path")
          .eq("source_url", sourceUrl)
          .eq("presenter", "sawyer")
          .eq("is_published", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error || !data?.storage_path) {
          if (active) setVideoUrl(null);
          return;
        }
        const { data: signed, error: signedError } = await supabase.storage
          .from("atfun-news-videos")
          .createSignedUrl(data.storage_path, 60 * 60);
        if (active && !signedError) setVideoUrl(signed?.signedUrl ?? null);
      } catch {
        if (active) setVideoUrl(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sourceUrl]);

  return (
    <section
      className="space-y-2 border-y border-border bg-black px-3 py-3 text-white"
      aria-label={`Sawyer presenter for ${headline}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black tracking-wide">SAWYER · ATFUN NEWS PRESENTER</span>
        <span className="text-[10px] font-bold text-blue-200">
          {loading ? "CHECKING VIDEO…" : videoUrl ? "SPEAKING VIDEO READY" : "VIDEO NOT GENERATED"}
        </span>
      </div>
      {videoUrl ? (
        <video
          key={videoUrl}
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          className="max-h-[70vh] w-full bg-black object-contain"
          aria-label={`Sawyer presenting: ${headline}`}
        />
      ) : (
        <div className="relative mx-auto w-full max-w-sm overflow-hidden bg-slate-950">
          {!portraitFailed ? (
            <img
              src={SAWYER_PORTRAIT_URL}
              alt="Sawyer, the selected ATFUN AI news presenter"
              loading="lazy"
              onError={() => setPortraitFailed(true)}
              className="mx-auto block aspect-[9/16] max-h-[70vh] w-full object-cover object-top"
            />
          ) : (
            <div className="flex aspect-[9/16] max-h-[70vh] items-center justify-center bg-slate-900 text-center text-2xl font-black text-white">
              SAWYER
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent px-4 pb-4 pt-12">
            <p className="text-lg font-black tracking-wide">SAWYER</p>
            <p className="text-xs font-semibold text-white/85">ATFUN AI NEWS PRESENTER</p>
          </div>
        </div>
      )}
      {!videoUrl && (
        <p className="text-center text-[11px] font-semibold text-white/70">
          {loading
            ? "Checking for this story’s finished Sawyer broadcast…"
            : "Sawyer’s selected appearance is shown here. The speaking video for this story has not been generated yet."}
        </p>
      )}
    </section>
  );
}
