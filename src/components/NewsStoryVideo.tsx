// One portrait stage: Sawyer opening, news visual, Sawyer closing.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const SAWYER_PORTRAIT_URL =
  "https://files2.heygen.ai/avatar/v3/d053c86337324512bef7ad909eb8a45b/half/2.2/raw_preview_image.webp?Expires=1797811200&Signature=F~Me8f1BXaBQW5McLgYSWXD227RerVMGqEsP5YquDI8ysXsZH9LkZ9DEdsn1P-8N2e0EVKlKzuGxaisS~IKFye~rnG7cSyMfOENGidAUG7ZQJ6MOxSxeVmnkqWIak0vSXj84k2HWbU8BoMd9cLg871kd6wTqWfKOX7JZQpgb9E5H93G--Mb0nndTYf5oDv6F9z48LylKQmsJe2U0m3rfY3rqgFDkVMfuYeMwXLlV3QVk5lWHsyZblrMdf8OE5t1VFYXG33y0LGM~xiXzi6kfQY0t5dIj66oqae0-L25YfTg~xLj2K7WTfPNLFSXns~Nmm3pQ3n~j5y2qKmpkLE5zfQ__&Key-Pair-Id=K3H8X2ML80PLF9";

type NewsStoryVideoProps = {
  sourceUrl?: string | null;
  headline: string;
  summary?: string | null;
  storyImageUrl?: string | null;
};

type Phase = "intro" | "news" | "outro";

function findMaleEnglishVoice() {
  if (!("speechSynthesis" in window)) return null;
  const english = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const maleName =
    /\b(male|david|mark|george|james|guy|ryan|brian|eric|roger|daniel|thomas|aaron|fred|oliver|arthur|liam|noah|andrew|matthew|christopher|edward|richard|kevin|paul|peter|sean|simon|nathan|brandon|stephen|tony|michael|john|chilemba)\b/i;
  const femaleName =
    /\b(female|zira|susan|hazel|heera|karen|samantha|victoria|moira|tessa|fiona|aria|jenny|emma|ava|libby|sonia|maisie|olivia|neerja|asilia)\b/i;
  return (
    english.find((voice) => {
      const identity = voice.name + " " + voice.voiceURI;
      return maleName.test(identity) && !femaleName.test(identity);
    }) ?? null
  );
}

export function NewsStoryVideo({
  sourceUrl,
  headline,
  summary,
  storyImageUrl,
}: NewsStoryVideoProps) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(sourceUrl));
  const [phase, setPhase] = useState<Phase>("intro");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [maleVoiceName, setMaleVoiceName] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);

  const enterFullscreen = async () => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (document.fullscreenElement !== player) {
        await player.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setSpeechError(
        "Full-screen playback is not available in this browser. Try opening ATFUN in Chrome.",
      );
    }
  };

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

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const chooseVoice = () => {
      const chosen = findMaleEnglishVoice();
      setMaleVoiceName(chosen?.name ?? "");
    };
    chooseVoice();
    window.speechSynthesis.onvoiceschanged = chooseVoice;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );

  const stop = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (timer.current) clearTimeout(timer.current);
    setIsSpeaking(false);
    setPhase("intro");
  };

  const play = () => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setSpeechError(
        "Speech playback is not supported in this browser. Please open ATFUN in Chrome.",
      );
      return;
    }
    window.speechSynthesis.cancel();
    if (timer.current) clearTimeout(timer.current);
    setSpeechError("");
    setPhase("intro");
    const voice = findMaleEnglishVoice();
    if (!voice) {
      setMaleVoiceName("");
      setSpeechError(
        "No identifiable male English voice is installed on this device. Install or enable an English male text-to-speech voice in Android settings, then try again. ATFUN will not substitute a female voice.",
      );
      return;
    }
    setMaleVoiceName(voice.name);

    const makeUtterance = (text: string, rate = 0.92) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = rate;
      utterance.pitch = 1;
      return utterance;
    };

    const intro = makeUtterance("NEWS ALERTS");
    const report = makeUtterance(
      [headline.trim(), summary?.trim()].filter(Boolean).join(". "),
      0.94,
    );
    const outro = makeUtterance("FOLLOW ATFUN ON ALL SOCIAL MEDIA PLATFORMS FOR LATEST UPDATES.");

    intro.onstart = () => setPhase("intro");
    intro.onend = () => setPhase("news");
    report.onstart = () => setPhase("news");
    report.onend = () => setPhase("outro");
    outro.onstart = () => setPhase("outro");
    outro.onend = () => {
      setIsSpeaking(false);
      setPhase("intro");
    };
    for (const utterance of [intro, report, outro]) {
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeechError("The voice could not finish playback. Please tap PLAY SAWYER again.");
      };
    }
    setIsSpeaking(true);
    window.speechSynthesis.speak(intro);
    window.speechSynthesis.speak(report);
    window.speechSynthesis.speak(outro);
  };

  const visualIsSawyer = phase !== "news";

  return (
    <section
      className="w-full space-y-2 bg-black px-3 py-3 text-white"
      aria-label={`Sawyer news broadcast: ${headline}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-black tracking-wide">SAWYER · ATFUN NEWS PRESENTER</span>
        <span className="text-[10px] font-bold text-blue-200">
          {loading ? "CHECKING VIDEO…" : videoUrl ? "VIDEO AVAILABLE" : "READY TO BROADCAST"}
        </span>
      </div>
      <div
        ref={playerRef}
        className="relative mx-auto aspect-[9/16] w-full max-w-sm overflow-hidden bg-slate-950 [&:fullscreen]:h-screen [&:fullscreen]:max-h-screen [&:fullscreen]:w-screen [&:fullscreen]:max-w-none [&:fullscreen]:aspect-auto"
      >
        {videoUrl ? (
          <video
            key={videoUrl}
            src={videoUrl}
            controls
            playsInline
            preload="metadata"
            onClick={enterFullscreen}
            className="absolute inset-0 h-full w-full bg-black object-contain"
          />
        ) : visualIsSawyer ? (
          !portraitFailed ? (
            <img
              src={SAWYER_PORTRAIT_URL}
              alt="Sawyer, ATFUN AI news presenter"
              loading="lazy"
              onError={() => setPortraitFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-3xl font-black">
              SAWYER
            </div>
          )
        ) : storyImageUrl ? (
          <img
            src={storyImageUrl}
            alt={`News visual: ${headline}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 px-6 text-center text-xl font-black">
            {headline}
          </div>
        )}
        <button
          type="button"
          onClick={enterFullscreen}
          aria-label="View news video full screen"
          title="Full screen"
          className="absolute right-3 top-3 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-black/75 text-2xl font-black text-white shadow-lg ring-1 ring-white/60"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3" />
          </svg>
        </button>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent px-4 pb-4 pt-12">
          <p className="text-2xl font-black tracking-wide drop-shadow-lg">
            {phase === "intro" ? "NEWS ALERTS" : phase === "news" ? headline : "FOLLOW ATFUN"}
          </p>
          <p className="text-sm font-bold text-white drop-shadow-lg">
            {phase === "intro"
              ? "ATFUN AI NEWS PRESENTER"
              : phase === "news"
                ? "LATEST NEWS UPDATE"
                : "FOLLOW ATFUN ON ALL SOCIAL MEDIA PLATFORMS FOR LATEST UPDATES"}
          </p>
        </div>
        {!videoUrl && (
          <button
            type="button"
            onClick={isSpeaking ? stop : play}
            disabled={loading}
            aria-label={isSpeaking ? "Stop Sawyer broadcast" : "Play Sawyer broadcast"}
            className="absolute left-1/2 top-1/2 z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 bg-black text-2xl font-black text-white shadow-xl transition hover:scale-105 hover:bg-black/90 disabled:opacity-50"
          >
            {isSpeaking ? "Ⅱ" : "▶"}
          </button>
        )}
      </div>
      {!videoUrl && (
        <>
          <p className="text-center text-[11px] font-semibold text-white/70">
            {isSpeaking
              ? phase === "intro"
                ? "Sawyer is opening the broadcast."
                : phase === "news"
                  ? "The news visual is on screen while the report is read."
                  : "Sawyer is delivering the closing message."
              : ""}
          </p>
          {maleVoiceName && (
            <p className="text-center text-[10px] text-white/50">Selected voice: {maleVoiceName}</p>
          )}
          {speechError && (
            <p role="alert" className="text-center text-xs font-bold text-amber-300">
              {speechError}
            </p>
          )}
        </>
      )}
    </section>
  );
}
