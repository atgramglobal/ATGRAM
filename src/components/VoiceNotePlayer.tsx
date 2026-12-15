import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function VoiceNotePlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const element = audio.current;
    if (element) {
      element.pause();
      element.currentTime = 0;
      element.playbackRate = 1;
    }
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setSpeed(1);
  }, [src]);

  function togglePlayback() {
    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      void element.play().catch(() => setPlaying(false));
    } else {
      element.pause();
    }
  }

  function changeSpeed() {
    const next = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
  }

  return (
    <div className="mt-2 flex min-w-0 max-w-64 items-center gap-2 rounded-xl border border-current/20 bg-black/5 p-2">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
      <div className="min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audio.current) audio.current.currentTime = next;
            setCurrentTime(next);
          }}
          aria-label="Voice note playback position"
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-[10px] tabular-nums opacity-75">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={changeSpeed}
        aria-label={`Playback speed ${speed} times. Change speed.`}
        className="shrink-0 rounded-md border border-current/20 px-1.5 py-1 text-[10px] font-bold"
      >
        {speed}×
      </button>
    </div>
  );
}
