import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type SoundUpload = {
  id: string;
  title: string;
  sound_type: string;
  audio_path: string;
  duration_ms: number | null;
  is_original: boolean;
  status: string;
  created_at: string;
};

export function MusicUploadStudio({ userId }: { userId: string }) {
  const [title, setTitle] = useState("");
  const [soundType, setSoundType] = useState("music");
  const [isOriginal, setIsOriginal] = useState(true);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [uploads, setUploads] = useState<SoundUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [username, setUsername] = useState("creator");

  async function loadUploads() {
    const db = supabase as any;
    const [{ data, error }, profile] = await Promise.all([
      db
        .from("sounds")
        .select("id,title,sound_type,audio_path,duration_ms,is_original,status,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      db.from("profiles").select("username").eq("id", userId).maybeSingle(),
    ]);
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") {
        toast.error("Sound library database is not installed yet. Apply migration 0044 first.");
      } else {
        toast.error(error.message || "Your sound uploads could not be loaded.");
      }
    } else {
      setUploads((data ?? []) as SoundUpload[]);
    }
    if (profile?.data?.username) setUsername(profile.data.username);
    setLoading(false);
  }

  useEffect(() => {
    void loadUploads();
  }, [userId]);

  useEffect(() => {
    if (!file) {
      setLocalPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setLocalPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let active = true;
    async function signPreviews() {
      const db = supabase as any;
      const entries = await Promise.all(
        uploads.map(async (sound) => {
          const { data } = await db.storage.from("media").createSignedUrl(sound.audio_path, 3600);
          return [sound.id, data?.signedUrl ?? ""] as const;
        }),
      );
      if (active) setPreviewUrls(Object.fromEntries(entries.filter((entry) => entry[1])));
    }
    void signPreviews();
    return () => {
      active = false;
    };
  }, [uploads]);

  function chooseAudio(nextFile: File | null) {
    setFile(nextFile);
    setDurationMs(null);
    if (!nextFile) return;
    const objectUrl = URL.createObjectURL(nextFile);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationMs(Math.round(audio.duration * 1000));
      }
      URL.revokeObjectURL(objectUrl);
    };
    audio.onerror = () => URL.revokeObjectURL(objectUrl);
    audio.src = objectUrl;
  }

  async function submitSound(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      toast.error("Choose an audio file first.");
      return;
    }
    if (!title.trim()) {
      toast.error("Enter a sound title.");
      return;
    }
    if (!rightsConfirmed) {
      toast.error("Confirm that you have permission to upload and license this sound.");
      return;
    }
    const allowed = new Set([
      "audio/mpeg",
      "audio/mp3",
      "audio/mp4",
      "audio/x-m4a",
      "audio/wav",
      "audio/x-wav",
      "audio/ogg",
      "audio/webm",
      "audio/aac",
      "audio/flac",
    ]);
    if (!allowed.has(file.type)) {
      toast.error("Choose an MP3, M4A, WAV, OGG, WebM, AAC or FLAC audio file.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Audio uploads must be 20 MB or smaller.");
      return;
    }
    setUploading(true);
    let uploadedPath = "";
    try {
      const db = supabase as any;
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90) || "audio";
      uploadedPath = `${userId}/sounds/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await db.storage.from("media").upload(uploadedPath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { error } = await db.from("sounds").insert({
        user_id: userId,
        title: title.trim().slice(0, 120),
        sound_type: soundType,
        audio_path: uploadedPath,
        duration_ms: durationMs,
        is_original: isOriginal,
        rights_confirmed: true,
        rights_territories: ["Worldwide"],
        status: "pending",
      });
      if (error) throw error;
      toast.success("Sound submitted for rights review.");
      setTitle("");
      setFile(null);
      setDurationMs(null);
      setRightsConfirmed(false);
      const input = document.getElementById("atfun-sound-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await loadUploads();
    } catch (error) {
      if (uploadedPath) {
        const db = supabase as any;
        await db.storage.from("media").remove([uploadedPath]);
      }
      toast.error(error instanceof Error ? error.message : "The sound could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  async function deletePending(sound: SoundUpload) {
    if (sound.status !== "pending") return;
    if (!window.confirm("Delete this pending sound upload?")) return;
    const db = supabase as any;
    const { error } = await db.from("sounds").delete().eq("id", sound.id).eq("user_id", userId);
    if (error) {
      toast.error(error.message);
      return;
    }
    await db.storage.from("media").remove([sound.audio_path]);
    setUploads((old) => old.filter((item) => item.id !== sound.id));
    toast.success("Pending sound deleted.");
  }

  const field = "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm";
  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 p-4">
      <div className="rounded-2xl border-2 border-ink bg-gradient-to-br from-fuchsia-950 via-purple-900 to-indigo-800 p-4 text-white shadow-pop">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/40 bg-white/15 text-2xl">
            🎧
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">
              Creator tools
            </p>
            <h2 className="text-xl font-black">ATFUN Music Studio</h2>
          </div>
        </div>
        <p className="mt-3 text-sm leading-5 text-white/85">
          Upload your music, voice recordings and original sound effects for the global ATFUN sound
          library.
        </p>
      </div>

      <form
        onSubmit={submitSound}
        className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
      >
        <h3 className="text-lg font-extrabold">Upload a sound</h3>
        <label className="block space-y-1 text-sm font-semibold">
          Sound title
          <input
            className={field}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Enter song or sound name"
            required
          />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          Sound category
          <select
            className={field}
            value={soundType}
            onChange={(e) => setSoundType(e.target.value)}
          >
            <option value="music">Music / Song</option>
            <option value="voice">Voice recording</option>
            <option value="nature">Nature sound</option>
            <option value="effect">Sound effect</option>
            <option value="other">Other sound</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          Audio file
          <input
            id="atfun-sound-file"
            className={field}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.aac,.flac"
            onChange={(e) => chooseAudio(e.target.files?.[0] ?? null)}
          />
          <span className="text-xs font-normal text-muted-foreground">
            MP3, M4A, WAV, OGG, WebM, AAC or FLAC · maximum 20 MB
          </span>
        </label>
        {file && (
          <div className="space-y-2 rounded-xl bg-muted/50 p-3">
            <p className="break-all text-sm font-semibold">{file.name}</p>
            <p className="text-xs text-muted-foreground">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
              {durationMs ? ` · ${Math.round(durationMs / 1000)} seconds` : ""}
            </p>
            <audio controls preload="metadata" src={localPreviewUrl} className="w-full" />
          </div>
        )}
        <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0"
            checked={isOriginal}
            onChange={(e) => setIsOriginal(e.target.checked)}
          />
          <span>
            <b>This is my original sound.</b>
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              Only select this if you created and own the recording. Otherwise the sound will be
              credited to you as its uploader, not labelled ORIGINAL SOUND.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 rounded-xl border border-border p-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0"
            checked={rightsConfirmed}
            onChange={(e) => setRightsConfirmed(e.target.checked)}
          />
          <span>
            I own or have written permission for all necessary rights in this recording and
            composition, including any samples and collaborators, and for worldwide social-post/Reel
            use. I grant ATFUN permission to host and make it available under its music terms.
          </span>
        </label>
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-5 text-muted-foreground">
          New uploads are private to you and marked <b>Pending review</b>. They will not appear in
          the public sound library or be reusable until ATFUN approves the rights and territory
          permissions.
        </div>
        <button
          type="submit"
          disabled={uploading || !file || !rightsConfirmed || !title.trim()}
          className="min-h-12 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading ? "Uploading sound…" : "Submit sound for review"}
        </button>
      </form>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold">My sound uploads</h3>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadUploads();
            }}
            className="rounded-full border border-border px-3 py-2 text-xs font-bold"
          >
            Refresh
          </button>
        </div>
        {loading ? (
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        ) : uploads.length ? (
          uploads.map((sound) => (
            <article
              key={sound.id}
              className="space-y-2 rounded-xl border border-border bg-card p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">{sound.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {sound.sound_type} ·{" "}
                    {sound.is_original
                      ? `ORIGINAL SOUND · @${username}`
                      : `Uploaded by @${username}`}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase ${sound.status === "approved" ? "bg-green-100 text-green-800" : sound.status === "rejected" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}
                >
                  {sound.status}
                </span>
              </div>
              {previewUrls[sound.id] && (
                <audio controls preload="none" src={previewUrls[sound.id]} className="w-full" />
              )}
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {sound.duration_ms
                    ? `${Math.round(sound.duration_ms / 1000)} sec`
                    : "Duration unavailable"}{" "}
                  · {new Date(sound.created_at).toLocaleDateString()}
                </span>
                {sound.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => void deletePending(sound)}
                    className="font-bold text-destructive"
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            You have not uploaded any sounds yet.
          </p>
        )}
      </div>
    </section>
  );
}
