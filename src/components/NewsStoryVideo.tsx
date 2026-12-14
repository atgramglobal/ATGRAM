import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type NewsStoryVideoProps = {
  sourceUrl?: string | null;
  headline: string;
};

export function NewsStoryVideo({ sourceUrl, headline }: NewsStoryVideoProps) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(sourceUrl));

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
      aria-label={`Video for ${headline}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black tracking-wide">SAWYER NEWS VIDEO</span>
        <span className="text-[10px] font-bold text-blue-200">
          {loading ? "CHECKING VIDEO…" : videoUrl ? "VIDEO READY" : "AWAITING VIDEO"}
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
          aria-label={headline}
        />
      ) : (
        <div className="flex min-h-24 items-center justify-center border border-white/20 px-4 text-center text-xs font-semibold text-white/75">
          {loading
            ? "Checking whether a Sawyer video has been published for this story…"
            : "A real Sawyer video has not been published for this story yet. It will appear here after the MP4 is generated and uploaded."}
        </div>
      )}
    </section>
  );
}
