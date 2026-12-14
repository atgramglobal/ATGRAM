import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type PresenterBulletin = {
  id: string;
  headline: string;
  presenter: "sawyer";
  storage_path: string;
  source_url: string | null;
  created_at: string;
};

type NewsScriptSource = {
  id: string;
  title: string;
  url: string;
  source: string;
  summary?: string;
  image?: string;
  verifiedSource?: boolean;
};

export function NewsPresenterStudio({
  userId,
  stories,
}: {
  userId: string;
  stories: NewsScriptSource[];
}) {
  const [isStaff, setIsStaff] = useState(false);
  const [records, setRecords] = useState<PresenterBulletin[]>([]);
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [headline, setHeadline] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [selectedStoryId, setSelectedStoryId] = useState("");
  const [scriptDraft, setScriptDraft] = useState("");
  const [storyVisualUrl, setStoryVisualUrl] = useState("");

  const eligibleStories = stories.filter((story) => story.verifiedSource && story.url);
  const selectedStory = eligibleStories.find((story) => story.id === selectedStoryId);

  function prepareStoryScript() {
    if (!selectedStory) {
      toast.error("Choose a story from a recognised publisher feed.");
      return;
    }
    const summary = (selectedStory.summary || "").trim();
    setHeadline(selectedStory.title.slice(0, 220));
    setSourceUrl(selectedStory.url);
    setStoryVisualUrl(selectedStory.image || "");
    if (!summary) {
      setScriptDraft("");
      toast.error(
        "No feed summary is available. Review the source article and write the narration manually.",
      );
      return;
    }
    setScriptDraft(`${selectedStory.title}\n\n${summary}`);
    toast.success("Draft prepared. Verify every detail against the source before recording.");
  }

  async function copyScriptDraft() {
    if (!scriptDraft.trim()) return;
    try {
      await navigator.clipboard.writeText(scriptDraft);
      toast.success("Sawyer narration copied.");
    } catch {
      toast.error("Could not copy the script on this device.");
    }
  }

  async function loadBulletins() {
    const db = supabase as any;
    const { data: staffResult } = await db.rpc("is_staff", { _user_id: userId });
    setIsStaff(Boolean(staffResult));

    const { data, error } = await db
      .from("news_presenter_videos")
      .select("id, headline, presenter, storage_path, source_url, created_at")
      .eq("is_published", true)
      .eq("presenter", "sawyer")
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      toast.error(
        "Presenter videos are not ready yet. The database migration may still be pending.",
      );
      setRecords([]);
      setVideoUrls({});
      return;
    }

    const rows = ((data ?? []) as PresenterBulletin[]).reverse();
    setRecords(rows);
    setActiveId((current) =>
      current && rows.some((row) => row.id === current) ? current : (rows[0]?.id ?? null),
    );
    if (!rows.length) {
      setVideoUrls({});
      return;
    }

    const { data: signed, error: signedError } = await supabase.storage
      .from("atfun-news-videos")
      .createSignedUrls(
        rows.map((row) => row.storage_path),
        60 * 60,
      );

    if (signedError) {
      toast.error("ATFUN could not open the stored presenter videos.");
      setVideoUrls({});
      return;
    }

    const next: Record<string, string> = {};
    (signed ?? []).forEach((entry, index) => {
      if (entry.signedUrl && rows[index]) next[rows[index].id] = entry.signedUrl;
    });
    setVideoUrls(next);
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await loadBulletins();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  async function publishBulletin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanHeadline = headline.trim();
    if (!cleanHeadline || cleanHeadline.length < 5 || cleanHeadline.length > 220) {
      toast.error("Enter a headline between 5 and 220 characters.");
      return;
    }
    if (!file || file.type !== "video/mp4") {
      toast.error("Choose an MP4 video file.");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error("The video must be 100 MB or smaller.");
      return;
    }

    let cleanSourceUrl: string | null = null;
    if (sourceUrl.trim()) {
      try {
        const parsed = new URL(sourceUrl.trim());
        if (parsed.protocol !== "https:") throw new Error("https required");
        cleanSourceUrl = parsed.toString();
      } catch {
        toast.error("The source link must be a valid HTTPS URL.");
        return;
      }
    }

    setUploading(true);
    const objectId = crypto.randomUUID();
    const storagePath = `${userId}/news-presenters/${objectId}.mp4`;
    try {
      const { error: uploadError } = await supabase.storage
        .from("atfun-news-videos")
        .upload(storagePath, file, {
          contentType: "video/mp4",
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const db = supabase as any;
      const { data, error } = await db
        .from("news_presenter_videos")
        .insert({
          headline: cleanHeadline,
          presenter: "sawyer",
          storage_path: storagePath,
          source_url: cleanSourceUrl,
          created_by: userId,
        })
        .select("id, headline, presenter, storage_path, source_url, created_at")
        .single();

      if (error) {
        await supabase.storage.from("atfun-news-videos").remove([storagePath]);
        throw error;
      }

      const { data: signed, error: signedError } = await supabase.storage
        .from("atfun-news-videos")
        .createSignedUrl(storagePath, 60 * 60);
      if (signedError) throw signedError;

      const saved = data as PresenterBulletin;
      setRecords((current) => [...current.filter((row) => row.id !== saved.id), saved].slice(-20));
      setActiveId(saved.id);
      if (signed.signedUrl)
        setVideoUrls((current) => ({ ...current, [saved.id]: signed.signedUrl }));
      setHeadline("");
      setSourceUrl("");
      setFile(null);
      setFileInputKey((key) => key + 1);
      toast.success("Presenter video published to ATFUN.");
    } catch (error) {
      toast.error((error as Error)?.message || "The presenter video could not be published.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section
      className="space-y-3 border-b border-border bg-background p-3"
      aria-label="ATFUN presenter bulletins"
    >
      <div>
        <h3 className="text-sm font-black">LATEST AI NEWS BULLETINS</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          One verified news story per video. Each video is stored in ATFUN media storage, not a
          temporary HeyGen link.
        </p>
      </div>

      {loading ? (
        <p className="py-4 text-center text-xs font-semibold text-muted-foreground">
          Loading presenter videos…
        </p>
      ) : records.length ? (
        <div className="space-y-3">
          {(() => {
            const activeIndex = Math.max(
              0,
              records.findIndex((row) => row.id === activeId),
            );
            const active = records[activeIndex] ?? records[0];
            return (
              <article className="overflow-hidden border border-blue-700 bg-black text-white">
                <div className="flex items-center justify-between gap-2 bg-blue-700 px-3 py-2 text-xs font-black">
                  <span>SAWYER · MALE NEWS PRESENTER</span>
                  <time dateTime={active.created_at}>
                    {new Date(active.created_at).toLocaleDateString()}
                  </time>
                </div>
                {videoUrls[active.id] ? (
                  <video
                    key={active.id}
                    src={videoUrls[active.id]}
                    controls
                    playsInline
                    preload="metadata"
                    autoPlay={autoAdvance}
                    onEnded={() => {
                      if (!autoAdvance || records.length < 2) return;
                      const next = records[(activeIndex + 1) % records.length];
                      setActiveId(next.id);
                    }}
                    className="aspect-[9/16] max-h-[70vh] w-full object-contain"
                    aria-label={active.headline}
                  />
                ) : (
                  <div className="flex aspect-[9/16] items-center justify-center px-4 text-center text-sm font-bold">
                    This video is temporarily unavailable. Refresh NEWS ALERTS to retry.
                  </div>
                )}
                <div className="space-y-2 p-3">
                  <h4 className="text-base font-black leading-snug">{active.headline}</h4>
                  {active.source_url && (
                    <a
                      href={active.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-sky-300 underline"
                    >
                      VIEW NEWS SOURCE
                    </a>
                  )}
                </div>
              </article>
            );
          })()}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black">NEWS VIDEO QUEUE · {records.length}</span>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(event) => setAutoAdvance(event.target.checked)}
                className="h-4 w-4 accent-blue-700"
              />
              AUTO-PLAY NEXT
            </label>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {records.map((record, index) => (
              <button
                key={record.id}
                type="button"
                onClick={() => setActiveId(record.id)}
                aria-pressed={activeId === record.id}
                className={`min-w-36 max-w-48 border-2 p-2 text-left text-xs font-bold ${activeId === record.id ? "border-blue-700 bg-blue-700 text-white" : "border-border bg-background text-foreground"}`}
              >
                <span className="block">{index + 1}. SAWYER</span>
                <span className="mt-1 block line-clamp-2">{record.headline}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="py-4 text-center text-xs font-semibold text-muted-foreground">
          No new AI news videos have been published yet. Upload the first video when it is ready.
        </p>
      )}

      {isStaff && (
        <section className="space-y-3 border-2 border-blue-700 bg-card p-3">
          <h3 className="text-sm font-black">PREPARE A SAWYER NEWS SCRIPT</h3>
          <p className="text-xs font-semibold text-muted-foreground">
            Select a story from a recognised publisher feed. This draft uses the feed headline and
            summary; it does not independently fact-check the article.
          </p>
          <a
            href="https://colab.research.google.com/github/atgramglobal/ATGRAM/blob/main/tools/ATFUN_AI_News_Video_Maker_Colab.ipynb"
            target="_blank"
            rel="noreferrer"
            className="flex min-h-12 items-center justify-center border-2 border-blue-700 bg-blue-700 px-3 text-center text-xs font-black text-white"
          >
            OPEN FREE SAWYER VIDEO MAKER · NO HEYGEN CREDITS
          </a>
          <label className="block space-y-1 text-xs font-bold">
            SELECT NEWS STORY
            <select
              value={selectedStoryId}
              onChange={(event) => setSelectedStoryId(event.target.value)}
              className="min-h-11 w-full border border-border bg-background px-3 text-sm font-semibold"
            >
              <option value="">Choose a story from a recognised publisher</option>
              {eligibleStories.map((story) => (
                <option key={story.id} value={story.id}>
                  {story.source} — {story.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={prepareStoryScript}
            disabled={!selectedStory}
            className="min-h-11 w-full bg-blue-700 px-4 text-sm font-black text-white disabled:opacity-50"
          >
            PREPARE SAWYER SCRIPT
          </button>
          {scriptDraft && (
            <>
              <label className="block space-y-1 text-xs font-bold">
                ONE-STORY NARRATION — REVIEW BEFORE USE
                <textarea
                  value={scriptDraft}
                  onChange={(event) => setScriptDraft(event.target.value)}
                  rows={6}
                  className="w-full border border-border bg-background p-3 text-sm font-medium"
                />
              </label>
              <button
                type="button"
                onClick={() => void copyScriptDraft()}
                className="min-h-10 w-full border-2 border-blue-700 px-3 text-xs font-black text-blue-700 dark:text-blue-300"
              >
                COPY SAWYER NARRATION
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(sourceUrl)
                      .then(() => toast.success("News source link copied."))
                      .catch(() => toast.error("Could not copy the source link."))
                  }
                  className="min-h-10 border border-blue-700 px-2 text-[11px] font-black text-blue-700 dark:text-blue-300"
                >
                  COPY SOURCE LINK
                </button>
                <button
                  type="button"
                  disabled={!storyVisualUrl}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(storyVisualUrl)
                      .then(() => toast.success("Story visual link copied."))
                      .catch(() => toast.error("Could not copy the story visual link."))
                  }
                  className="min-h-10 border border-blue-700 px-2 text-[11px] font-black text-blue-700 dark:text-blue-300 disabled:opacity-40"
                >
                  COPY STORY VISUAL LINK
                </button>
              </div>
              {!storyVisualUrl && (
                <p className="text-[11px] font-semibold text-amber-600">
                  This feed item has no image URL. Add a direct news image or video URL in the free
                  video maker.
                </p>
              )}
            </>
          )}
        </section>
      )}

      {isStaff && (
        <form onSubmit={publishBulletin} className="space-y-3 border-2 border-blue-700 bg-card p-3">
          <h3 className="text-sm font-black">PUBLISH A SAWYER NEWS VIDEO</h3>
          <label className="block space-y-1 text-xs font-bold">
            NEWS HEADLINE
            <input
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              maxLength={220}
              required
              placeholder="Enter the headline shown below the video"
              className="min-h-11 w-full border border-border bg-background px-3 text-sm font-semibold"
            />
          </label>
          <label className="block space-y-1 text-xs font-bold">
            VERIFIED NEWS SOURCE LINK (OPTIONAL)
            <input
              type="url"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://…"
              className="min-h-11 w-full border border-border bg-background px-3 text-sm font-semibold"
            />
          </label>
          <label className="block space-y-1 text-xs font-bold">
            MP4 VIDEO (MAXIMUM 100 MB)
            <input
              key={fileInputKey}
              type="file"
              accept="video/mp4,.mp4"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              required
              className="block w-full text-xs file:mr-2 file:min-h-10 file:border-0 file:bg-blue-700 file:px-3 file:font-bold file:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="min-h-11 w-full bg-blue-700 px-4 text-sm font-black text-white disabled:opacity-50"
          >
            {uploading ? "UPLOADING VIDEO…" : "PUBLISH NEWS VIDEO"}
          </button>
        </form>
      )}
    </section>
  );
}
