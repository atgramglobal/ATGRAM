import { useRef, useState } from "react";
import { Maximize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from "lucide-react";

const SAWYER_NEWS_VIDEO_URL =
  "https://files2.heygen.ai/movio/video/faf384491edc1b5134832c7412fd7331/bb421598ca834fc588bacf0538bce1d1/caption.mp4";

type Anchor = "cora" | "sawyer";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return minutes + ":" + remainder;
}

export function NewsPresenterStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [anchor, setAnchor] = useState<Anchor>("sawyer");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [attempt, setAttempt] = useState(0);

  function chooseAnchor(next: Anchor) {
    videoRef.current?.pause();
    setIsPlaying(false);
    setCurrentTime(0);
    setHasError(false);
    setAnchor(next);
    if (next === "sawyer") setIsBuffering(true);
  }

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video || anchor !== "sawyer" || hasError) return;
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setHasError(true);
      }
    } else {
      video.pause();
    }
  }

  function seekBy(seconds: number) {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
  }

  async function toggleFullscreen() {
    const stage = stageRef.current;
    if (!stage) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      // Fullscreen is not supported by every embedded browser.
    }
  }

  function retry() {
    setHasError(false);
    setIsBuffering(true);
    setAttempt((value) => value + 1);
  }

  return (
    <section
      aria-label="ATFUN AI news presenter stage"
      className="mx-3 mt-3 overflow-hidden border border-cyan-400/50 bg-slate-950 text-white shadow-xl"
    >
      <div className="flex flex-wrap gap-2 border-b border-white/10 bg-slate-900 p-2">
        <button
          type="button"
          onClick={() => chooseAnchor("cora")}
          aria-pressed={anchor === "cora"}
          className={`min-h-10 flex-1 rounded-lg border px-3 text-xs font-black transition-colors ${
            anchor === "cora"
              ? "border-cyan-300 bg-cyan-500/20 text-white"
              : "border-white/15 bg-slate-800 text-slate-300"
          }`}
        >
          🎙️ Cora · Kenya Headlines
        </button>
        <button
          type="button"
          onClick={() => chooseAnchor("sawyer")}
          aria-pressed={anchor === "sawyer"}
          className={`min-h-10 flex-1 rounded-lg border px-3 text-xs font-black transition-colors ${
            anchor === "sawyer"
              ? "border-cyan-300 bg-cyan-500/20 text-white"
              : "border-white/15 bg-slate-800 text-slate-300"
          }`}
        >
          🎙️ Sawyer · World Headlines
        </button>
      </div>

      <div className="bg-gradient-to-br from-[#0a1020] to-[#020617] p-3">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-[10px] font-black tracking-wider text-rose-200">
            <span className="size-2 animate-pulse rounded-full bg-rose-400" />
            AI WORLD DESK
          </span>
          <span className="text-[11px] font-bold text-cyan-100">
            {anchor === "sawyer" ? "Sawyer · Global Headlines" : "Cora · Kenya Headlines"}
          </span>
        </div>

        <div ref={stageRef} className="relative overflow-hidden border border-cyan-300/30 bg-black">
          {anchor === "sawyer" ? (
            <>
              <video
                key={attempt}
                ref={videoRef}
                src={SAWYER_NEWS_VIDEO_URL}
                playsInline
                preload="metadata"
                controls
                controlsList="nodownload"
                className="aspect-video max-h-[65vh] w-full bg-black object-contain"
                aria-label="Sawyer, ATFUN Global Headlines"
                onLoadStart={() => {
                  setIsBuffering(true);
                  setHasError(false);
                }}
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => {
                  setIsBuffering(false);
                  setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onLoadedMetadata={(event) => {
                  setDuration(event.currentTarget.duration);
                  setIsBuffering(false);
                }}
                onCanPlay={() => setIsBuffering(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() => {
                  setIsBuffering(false);
                  setIsPlaying(false);
                  setHasError(true);
                }}
                muted={isMuted}
              />
              {isBuffering && !hasError && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/70">
                  <span className="size-9 animate-spin rounded-full border-4 border-cyan-200/25 border-t-cyan-300" />
                  <span className="text-xs font-bold text-cyan-50">CONNECTING TO WORLD DESK…</span>
                </div>
              )}
              {hasError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-4 text-center">
                  <p className="text-sm font-black">Broadcast connection interrupted</p>
                  <p className="text-xs text-slate-300">
                    The video host may be unavailable. Try reconnecting.
                  </p>
                  <button
                    type="button"
                    onClick={retry}
                    className="min-h-11 rounded-lg bg-cyan-500 px-4 text-sm font-black text-slate-950"
                  >
                    Tap to Retry Broadcast
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => void togglePlayback()}
                aria-label={isPlaying ? "Pause Sawyer broadcast" : "Play Sawyer broadcast"}
                className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-slate-950/70 text-white shadow-lg"
              >
                {isPlaying ? <Pause className="size-7" /> : <Play className="ml-1 size-7" />}
              </button>
            </>
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-slate-950 px-6 text-center">
              <span className="text-4xl">🎙️</span>
              <p className="text-sm font-black">Cora’s Kenya Headlines</p>
              <p className="max-w-sm text-xs leading-5 text-slate-300">
                Cora’s video stream has not been supplied or published yet. Her tab is ready, but no
                broadcast is shown until a real Cora MP4 is connected.
              </p>
            </div>
          )}
        </div>

        {anchor === "sawyer" && (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-200">
              <span>SAWYER · GLOBAL HEADLINES</span>
              <span>
                {duration ? formatTime(duration) : "Duration loading"} · Captions availability
                depends on the source video
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="min-w-10 text-right text-[10px] tabular-nums">
                {formatTime(currentTime)}
              </span>
              <input
                aria-label="Seek through Sawyer broadcast"
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={(event) => {
                  if (videoRef.current) videoRef.current.currentTime = Number(event.target.value);
                }}
                className="h-2 min-w-0 flex-1 accent-cyan-400"
              />
              <span className="min-w-10 text-[10px] tabular-nums">{formatTime(duration)}</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="Back 10 seconds"
                className="grid size-10 place-items-center rounded-lg border border-white/15 bg-slate-800"
              >
                <RotateCcw className="size-5" />
                <span className="sr-only">10</span>
              </button>
              <button
                type="button"
                onClick={() => void togglePlayback()}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="grid size-10 place-items-center rounded-lg border border-white/15 bg-slate-800"
              >
                {isPlaying ? <Pause className="size-5" /> : <Play className="size-5" />}
              </button>
              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="Forward 10 seconds"
                className="grid size-10 place-items-center rounded-lg border border-white/15 bg-slate-800"
              >
                <RotateCw className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((value) => !value)}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="grid size-10 place-items-center rounded-lg border border-white/15 bg-slate-800"
              >
                {isMuted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
              </button>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Fullscreen"
                className="grid size-10 place-items-center rounded-lg border border-white/15 bg-slate-800"
              >
                <Maximize className="size-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
