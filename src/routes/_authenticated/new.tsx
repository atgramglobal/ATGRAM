import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Sparkles, Type, Ban, MapPin, ArrowLeft } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia } from "@/lib/atfun";
import { useSubProfiles } from "@/components/SubProfilesManager";
import { Button } from "@/components/ui/button";
import { generateAltText } from "@/lib/alt-text.functions";
import { photoDataUrl, preparePhoto } from "@/lib/photo";
import { TextPost } from "@/components/TextPost";
import {
  canUseTextBackground,
  TEXT_BACKGROUNDS,
  validateTextPost,
  type TextBackground,
} from "@/lib/text-post";
import { normalizePostLocation } from "@/lib/post-location";
import { getReelEffect, REEL_EFFECTS, type ReelEffectId } from "@/lib/reel-effects";

export const Route = createFileRoute("/_authenticated/new")({
  head: () => ({
    meta: [
      { title: "New post — ATFUN" },
      { name: "description", content: "Share a thought, photo or video on ATFUN." },
      { property: "og:title", content: "New post — ATFUN" },
      { property: "og:description", content: "Share a thought, photo or video on ATFUN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { caption?: string; effect?: ReelEffectId } => ({
    ...(typeof s["caption"] === "string" ? { caption: s["caption"].slice(0, 2200) } : {}),
    ...(typeof s["effect"] === "string" && REEL_EFFECTS.some((effect) => effect.id === s["effect"])
      ? { effect: s["effect"] as ReelEffectId }
      : {}),
  }),
  component: NewPost,
});

function explainPostMigrationError(error: { code?: string; message?: string }) {
  const missingSchemaCodes = ["42703", "PGRST202", "PGRST204", "PGRST205", "42P01"];
  if (error.code && missingSchemaCodes.includes(error.code)) {
    return new Error(
      "ATFUN post privacy, tagging and collaboration need database migration 0051. Apply the migration before publishing with these options.",
    );
  }
  return error;
}

type ComposerSound = {
  id: string;
  title: string;
  sound_type: string;
  audio_path: string;
  is_original: boolean;
  user_id: string;
};

function NewPost() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const search = Route.useSearch();
  const [caption, setCaption] = useState(search.caption ?? "");
  const [mentionMatches, setMentionMatches] = useState<
    { id: string; username: string; display_name: string | null }[]
  >([]);
  const [mentionTerm, setMentionTerm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [describing, setDescribing] = useState(false);
  const [altText, setAltText] = useState("");
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const selection = useRef(0);
  const describe = useServerFn(generateAltText);
  const [postAs, setPostAs] = useState("");
  const [mode, setMode] = useState<"media" | "text">("media");
  const [selectedEffect, setSelectedEffect] = useState<ReelEffectId>(search.effect ?? "none");
  const [selectedSpeed, setSelectedSpeed] = useState(1);
  const [background, setBackground] = useState<TextBackground | null>(null);
  const [location, setLocation] = useState("");
  const [aspectRatio, setAspectRatio] = useState("4 / 5");
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [taggedPeople, setTaggedPeople] = useState("");
  const [closeFriendUsernames, setCloseFriendUsernames] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [topics, setTopics] = useState("");
  const [audience, setAudience] = useState("everyone");
  const [viewOnce, setViewOnce] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowRemix, setAllowRemix] = useState(true);
  const [allowSharing, setAllowSharing] = useState(true);
  const previewAdjustments = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) ${getReelEffect(selectedEffect).filter}`;
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const DRAFT_KEY = "atfun-post-draft:v1";
  useEffect(() => {
    if (search.caption) return;
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft: unknown = JSON.parse(raw);
      if (!draft || typeof draft !== "object") return;
      const saved = draft as { caption?: unknown; altText?: unknown; savedAt?: unknown };
      if (typeof saved.caption !== "string" || typeof saved.savedAt !== "string") return;
      setCaption(saved.caption.slice(0, 2200));
      setAltText(typeof saved.altText === "string" ? saved.altText.slice(0, 1000) : "");
      setDraftSavedAt(saved.savedAt);
      setDraftRestored(true);
    } catch {
      window.localStorage.removeItem(DRAFT_KEY);
    }
  }, [search.caption]);

  const [musicTitle, setMusicTitle] = useState("");
  const [musicArtist, setMusicArtist] = useState("");
  const [selectedSoundId, setSelectedSoundId] = useState("");
  const { data: availableSounds = [], isLoading: soundsLoading } = useQuery<ComposerSound[]>({
    queryKey: ["approved-sounds-for-composer", userId],
    queryFn: async () => {
      const db = supabase as any;
      const { data, error } = await db
        .from("sounds")
        .select("id, title, sound_type, audio_path, is_original, user_id")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205") return [];
        throw error;
      }
      return (data ?? []) as ComposerSound[];
    },
    retry: false,
  });
  const selectedSound = availableSounds.find((sound) => sound.id === selectedSoundId);
  const { data: selectedSoundUrl } = useQuery<string | null>({
    queryKey: ["composer-sound-preview", selectedSoundId],
    enabled: !!selectedSound?.audio_path,
    queryFn: async () => {
      const audioPath = selectedSound?.audio_path;
      if (!audioPath) return null;
      const { data, error } = await supabase.storage.from("media").createSignedUrl(audioPath, 600);
      if (error) throw error;
      return data.signedUrl;
    },
    retry: false,
  });
  const effectiveBackground = canUseTextBackground(caption) ? background : null;

  function removeSelectedMedia() {
    selection.current += 1;
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles([]);
    setFile(null);
    setPreview(null);
    setPreviews([]);
    setAltText("");
    setDescriptionError(null);
    setPreparing(false);
    const picker = document.getElementById("atfun-create-media") as HTMLInputElement | null;
    if (picker) picker.value = "";
  }
  const { data: subs = [] } = useSubProfiles(userId);
  useEffect(() => {
    let active = true;
    async function loadCloseFriends() {
      const { data: rows, error } = await (supabase as any)
        .from("close_friends")
        .select("friend_id")
        .eq("owner_id", userId);
      if (!active || error || !rows?.length) return;
      const ids = rows.map((row: { friend_id: string }) => row.friend_id);
      const { data: people } = await supabase.from("profiles").select("username").in("id", ids);
      if (active && people)
        setCloseFriendUsernames(
          (current) => current || people.map((person) => "@" + person.username).join(", "),
        );
    }
    void loadCloseFriends();
    return () => {
      active = false;
    };
  }, [userId]);
  useEffect(
    () => () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    },
    [previews],
  );
  useEffect(() => {
    if (mentionTerm === null || mentionTerm.length > 20) {
      setMentionMatches([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name")
        .ilike("username", `${mentionTerm}%`)
        .neq("id", userId)
        .order("username")
        .limit(6);
      if (!active) return;
      if (error) {
        setMentionMatches([]);
        return;
      }
      setMentionMatches(data ?? []);
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mentionTerm, userId]);

  function updateCaption(value: string) {
    setCaption(value);
    const match = value.match(/(?:^|\s)@([a-zA-Z0-9_]{0,20})$/);
    setMentionTerm(match?.[1] ?? null);
  }

  function insertMention(username: string) {
    setCaption((current) =>
      current.replace(
        /(?:^|\s)@[a-zA-Z0-9_]{0,20}$/,
        (token) =>
          `${token.startsWith(" ") ? " " : token.startsWith("\n") ? "\n" : ""}@${username} `,
      ),
    );
    setMentionTerm(null);
    setMentionMatches([]);
  }

  async function choosePhoto(chosen: File) {
    const version = ++selection.current;
    setPreparing(true);
    setFile(null);
    setFiles([]);
    setPreview(null);
    setPreviews([]);
    setAltText("");
    setDescriptionError(null);
    if (chosen.type.startsWith("video/")) {
      setPreparing(false);
      if (!["video/mp4", "video/webm", "video/quicktime"].includes(chosen.type)) {
        toast.error("Choose an MP4, WebM or MOV video.");
        return;
      }
      const url = URL.createObjectURL(chosen);
      setFile(chosen);
      setFiles([chosen]);
      setPreview(url);
      setPreviews([url]);
      return;
    }
    try {
      const prepared = await preparePhoto(chosen);
      if (version !== selection.current) return;
      const url = URL.createObjectURL(prepared);
      setFile(prepared);
      setFiles([prepared]);
      setPreview(url);
      setPreviews([url]);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      if (version === selection.current) setPreparing(false);
    }
  }

  async function describePhoto() {
    if (!file || file.type.startsWith("video/") || describing) return;
    const version = selection.current;
    setDescribing(true);
    setDescriptionError(null);
    try {
      const result = await describe({ data: { image: await photoDataUrl(file) } });
      if (version !== selection.current) return;
      if (result.error) setDescriptionError(result.error);
      else if (result.text) setAltText(result.text);
    } catch (error) {
      if (version === selection.current) setDescriptionError((error as Error).message);
    } finally {
      setDescribing(false);
    }
  }

  function saveDraft() {
    if (busy || preparing || describing) return;
    const draft = { caption, altText, savedAt: new Date().toISOString() };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setDraftSavedAt(draft.savedAt);
      setDraftRestored(false);
      toast.success("Text draft saved on this device. Media files are not included.");
    } catch {
      toast.error("Could not save the draft on this device.");
    }
  }

  function clearComposer() {
    if (busy || preparing || describing) return;
    selection.current += 1;
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles([]);
    setFile(null);
    setPreview(null);
    setPreviews([]);
    setCaption("");
    setAltText("");
    setDescriptionError(null);
    setLocation("");
    setTaggedPeople("");
    setCloseFriendUsernames("");
    setCollaborators("");
    setTopics("");
    setMusicTitle("");
    setMusicArtist("");
    setSelectedSoundId("");
    setPostAs("");
    setBackground(null);
    setSelectedEffect("none");
    setSelectedSpeed(1);
    setAspectRatio("4 / 5");
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setTaggedPeople("");
    setCollaborators("");
    setTopics("");
    setAudience("everyone");
    setViewOnce(false);
    setAllowComments(true);
    setAllowRemix(true);
    setAllowSharing(true);
    setMentionTerm(null);
    setMentionMatches([]);
    setDraftRestored(false);
    setDraftSavedAt(null);
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      toast.error("The composer was cleared, but the saved draft could not be removed.");
    }
  }

  async function applyPhotoEdits(source: File): Promise<File> {
    if (source.type.startsWith("video/")) return source;
    const bitmap = await createImageBitmap(source);
    const rotatedWidth = rotation % 180 === 0 ? bitmap.width : bitmap.height;
    const rotatedHeight = rotation % 180 === 0 ? bitmap.height : bitmap.width;
    const rotated = document.createElement("canvas");
    rotated.width = rotatedWidth;
    rotated.height = rotatedHeight;
    const rotatedContext = rotated.getContext("2d");
    if (!rotatedContext) {
      bitmap.close();
      throw new Error("Your browser could not prepare this photo.");
    }
    rotatedContext.translate(rotatedWidth / 2, rotatedHeight / 2);
    rotatedContext.rotate((rotation * Math.PI) / 180);
    rotatedContext.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    bitmap.close();

    const [ratioWidth, ratioHeight] = aspectRatio.split("/").map((part) => Number(part.trim()));
    const targetRatio = ratioWidth && ratioHeight ? ratioWidth / ratioHeight : 4 / 5;
    let cropWidth = rotated.width;
    let cropHeight = rotated.height;
    if (cropWidth / cropHeight > targetRatio) cropWidth = cropHeight * targetRatio;
    else cropHeight = cropWidth / targetRatio;
    const left = (rotated.width - cropWidth) / 2;
    const top = (rotated.height - cropHeight) / 2;
    const output = document.createElement("canvas");
    output.width = Math.max(1, Math.round(cropWidth));
    output.height = Math.max(1, Math.round(cropHeight));
    const context = output.getContext("2d");
    if (!context) throw new Error("Your browser could not crop this photo.");
    context.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    context.drawImage(rotated, left, top, cropWidth, cropHeight, 0, 0, output.width, output.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      output.toBlob(
        (value) =>
          value ? resolve(value) : reject(new Error("Could not export the edited photo.")),
        "image/jpeg",
        0.92,
      );
    });
    return new File([blob], source.name.replace(/\\.[^.]+$/, "") + "-edited.jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  }

  async function resolveUsernames(value: string, label: string, maximum: number) {
    const usernames = [
      ...new Set(
        value
          .split(",")
          .map((name) => name.trim().replace(/^@/, "").toLowerCase())
          .filter(Boolean),
      ),
    ];
    if (usernames.length > maximum) throw new Error(`Choose no more than ${maximum} ${label}.`);
    if (usernames.some((name) => !/^[a-z0-9_]{2,20}$/.test(name))) {
      throw new Error(`Check the ${label} usernames. Use 2–20 letters, numbers or underscores.`);
    }
    if (!usernames.length) return [];
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username")
      .in("username", usernames);
    if (error) throw error;
    const found = data ?? [];
    const missing = usernames.filter(
      (name) => !found.some((profile) => profile.username.toLowerCase() === name),
    );
    if (missing.length)
      throw new Error(`ATFUN could not find: ${missing.map((name) => "@" + name).join(", ")}.`);
    return found.filter((profile) => profile.id !== userId);
  }

  async function submit() {
    if (busy || (mode === "media" ? files.length === 0 : !caption.trim())) return;
    if (viewOnce && (mode !== "media" || files.length !== 1)) {
      toast.error("View Once supports one photo or video per post.");
      return;
    }
    setBusy(true);
    const uploaded: string[] = [];
    try {
      const tagProfiles = await resolveUsernames(taggedPeople, "tagged people", 20);
      const collaboratorProfiles = await resolveUsernames(collaborators, "collaborators", 5);
      const closeFriendProfiles =
        audience === "close_friends"
          ? await resolveUsernames(closeFriendUsernames, "close friends", 200)
          : [];
      if (audience === "close_friends" && closeFriendProfiles.length === 0) {
        throw new Error("Add at least one close friend before publishing to Close Friends.");
      }
      const extraCaption = [
        topics.trim()
          ? topics
              .trim()
              .split(",")
              .map((topic) => topic.trim())
              .filter(Boolean)
              .map((topic) => (topic.startsWith("#") ? topic : `#${topic.replace(/\s+/g, "")}`))
              .join(" ")
          : "",
      ]
        .filter(Boolean)
        .join("\n");
      const finalCaption = [caption.trim(), extraCaption].filter(Boolean).join("\n");
      const text = mode === "text" ? validateTextPost(finalCaption, effectiveBackground) : null;
      if (mode === "media") {
        for (const mediaFile of files)
          uploaded.push(await uploadMedia(userId, await applyPhotoEdits(mediaFile)));
      }
      const path = uploaded[0] ?? "";
      const { data: created, error } = await (supabase as any)
        .from("posts")
        .insert({
          user_id: userId,
          reel_effect: mode === "media" ? selectedEffect : "none",
          reel_speed: mode === "media" && file?.type.startsWith("video/") ? selectedSpeed : 1,
          image_url: path,
          caption: text?.caption ?? (finalCaption || null),
          alt_text: mode === "media" ? altText.trim() || null : null,
          sub_profile_id: postAs || null,
          post_type: mode,
          bg_gradient: text?.bg_gradient ?? null,
          location: normalizePostLocation(location) ?? null,
          audience,
          allow_comments: allowComments,
          allow_remix: allowRemix,
          allow_sharing: allowSharing,
          view_once: viewOnce,
        })
        .select("id")
        .single();
      if (error || !created) {
        if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
        throw error
          ? explainPostMigrationError(error)
          : new Error("The post could not be created.");
      }
      if (audience === "close_friends") {
        const { error: closeFriendsError } = await (supabase as any).rpc("save_close_friends", {
          p_friend_ids: closeFriendProfiles.map((profile) => profile.id),
        });
        if (closeFriendsError) {
          await supabase.from("posts").delete().eq("id", created.id);
          if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
          throw explainPostMigrationError(closeFriendsError);
        }
      }
      if (tagProfiles.length) {
        const { error: tagError } = await (supabase as any).from("post_tags").insert(
          tagProfiles.map((profile) => ({
            post_id: created.id,
            tagged_user_id: profile.id,
            created_by: userId,
          })),
        );
        if (tagError) {
          await supabase.from("posts").delete().eq("id", created.id);
          if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
          throw explainPostMigrationError(tagError);
        }
      }
      if (collaboratorProfiles.length) {
        const { error: collaboratorError } = await (supabase as any)
          .from("post_collaborators")
          .insert(
            collaboratorProfiles.map((profile) => ({
              post_id: created.id,
              owner_id: userId,
              invited_user_id: profile.id,
            })),
          );
        if (collaboratorError) {
          await supabase.from("posts").delete().eq("id", created.id);
          if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
          throw explainPostMigrationError(collaboratorError);
        }
      }
      if (selectedSoundId) {
        const { error: soundError } = await (supabase as any).from("post_sounds").insert({
          post_id: created.id,
          sound_id: selectedSoundId,
          clip_start_ms: 0,
          clip_end_ms: null,
        });
        if (soundError) {
          const soundTablesMissing =
            soundError.code === "42P01" ||
            soundError.code === "PGRST200" ||
            soundError.code === "PGRST205";
          if (soundTablesMissing) {
            toast.warning(
              "Post published without its selected sound. Apply migration 0044 to enable the sound library.",
            );
          } else {
            await supabase.from("posts").delete().eq("id", created.id);
            if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
            throw soundError;
          }
        }
      }
      if (musicTitle.trim() && musicArtist.trim()) {
        const { error: musicError } = await (supabase as any).from("post_music").insert({
          post_id: created.id,
          track_title: musicTitle.trim(),
          artist_name: musicArtist.trim(),
        });
        if (musicError) {
          const musicTableMissing = musicError.code === "42P01" || musicError.code === "PGRST205";
          if (musicTableMissing) {
            toast.warning(
              "Post published without music credit. Apply migration 0042 to enable music attribution.",
            );
          } else {
            await supabase.from("posts").delete().eq("id", created.id);
            if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
            throw musicError;
          }
        }
      }
      if (uploaded.length > 1) {
        const { error: mediaError } = await (supabase as any)
          .from("post_media")
          .insert(
            uploaded.map((media_path, position) => ({ post_id: created.id, media_path, position })),
          );
        if (mediaError) {
          const mediaTableMissing =
            mediaError.code === "42P01" ||
            mediaError.code === "PGRST200" ||
            mediaError.code === "PGRST205";
          if (mediaTableMissing) {
            // Keep the successfully-created post and its primary media usable
            // until migration 0033 is applied; clean up extra uploaded files.
            await supabase.storage.from("media").remove(uploaded.slice(1));
            toast.warning(
              "Your post was published with its first photo. Apply migration 0033 to enable multi-photo posts.",
            );
          } else {
            await supabase.from("posts").delete().eq("id", created.id);
            await supabase.storage.from("media").remove(uploaded);
            throw mediaError;
          }
        }
      }
      await qc.invalidateQueries({ queryKey: ["posts"] });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      await qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Posted!");
      navigate({ to: "/feed" });
    } catch (e) {
      if (uploaded.length) await supabase.storage.from("media").remove(uploaded);
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-[100] flex h-14 items-center bg-blue-700 px-3 pt-[env(safe-area-inset-top)] text-white shadow-md">
        <button
          type="button"
          onClick={() => navigate({ to: "/feed" })}
          aria-label="Back to ATFUN"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15"
        >
          <ArrowLeft className="h-6 w-6" strokeWidth={3} />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-center text-base font-black uppercase tracking-wide">
          CREATE
        </h1>
        <span aria-hidden="true" className="h-10 w-10 shrink-0" />
      </header>
      <main className="mx-auto min-h-dvh w-full max-w-5xl space-y-5 px-3 pb-[calc(76px+env(safe-area-inset-bottom))] pt-[calc(68px+env(safe-area-inset-top))] sm:px-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          \n{" "}
          <div>
            <p className="text-lg font-black tracking-tight">New post</p>
            <p className="text-xs text-muted-foreground">Share photos, videos or a text update</p>
          </div>
          \n{" "}
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-extrabold text-primary">
            ATFUN CREATE
          </span>
          \n{" "}
        </div>
        <div className="flex gap-1 rounded-xl bg-muted p-1" role="group" aria-label="Post type">
          <Button
            variant={mode === "media" ? "pop" : "ghost"}
            aria-pressed={mode === "media"}
            disabled={busy || preparing || describing}
            onClick={() => setMode("media")}
          >
            <ImagePlus className="h-4 w-4" />
            Photo / video
          </Button>
          <Button
            variant={mode === "text" ? "pop" : "ghost"}
            aria-pressed={mode === "text"}
            disabled={busy || preparing || describing}
            onClick={() => setMode("text")}
          >
            <Type className="h-4 w-4" />
            Text
          </Button>
        </div>
        {mode === "text" ? (
          <TextPost text={caption} background={effectiveBackground} preview />
        ) : (
          <label
            style={{ aspectRatio }}
            className="relative flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-border bg-muted"
          >
            {preview && file?.type.startsWith("video/") ? (
              <video
                src={preview}
                controls
                muted
                playsInline
                className="h-full w-full bg-black object-contain"
                style={{ filter: previewAdjustments, transform: `rotate(${rotation}deg)` }}
                onLoadedMetadata={(event) => {
                  event.currentTarget.playbackRate = selectedSpeed;
                }}
              />
            ) : previews.length > 1 ? (
              <div className="grid h-full w-full grid-cols-2 gap-1 overflow-hidden">
                {previews.map((url, index) => (
                  <img
                    key={url}
                    src={url}
                    alt={`Selected photo ${index + 1}`}
                    className="h-full w-full object-cover"
                    style={{ filter: previewAdjustments, transform: `rotate(${rotation}deg)` }}
                  />
                ))}
              </div>
            ) : preview ? (
              <img
                src={preview}
                alt={altText || "Selected photo"}
                className="h-full w-full object-cover"
                style={{ filter: previewAdjustments, transform: `rotate(${rotation}deg)` }}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-accent-foreground">
                <ImagePlus className="h-12 w-12" />
                <span className="font-bold">
                  {preparing ? "Preparing photo…" : "Tap to choose up to 10 photos or one video"}
                </span>
              </div>
            )}
            <input
              id="atfun-create-media"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
              aria-label="Choose a photo or video"
              disabled={busy || describing || preparing}
              className="hidden"
              onChange={(e) => {
                const selected = Array.from(e.target.files ?? []);
                if (!selected.length) return;
                if (selected.length > 10) {
                  toast.error("Choose up to 10 photos.");
                  return;
                }
                if (
                  selected.some((item) => item.type.startsWith("video/")) &&
                  selected.length > 1
                ) {
                  toast.error("Choose one video at a time.");
                  return;
                }
                if (selected.length === 1) {
                  const firstSelected = selected[0];
                  if (firstSelected) void choosePhoto(firstSelected);
                  return;
                }
                const version = ++selection.current;
                setPreparing(true);
                setFile(null);
                setFiles([]);
                setPreview(null);
                setPreviews([]);
                setAltText("");
                Promise.all(selected.map((item) => preparePhoto(item)))
                  .then((prepared) => {
                    if (version !== selection.current) return;
                    const firstPrepared = prepared[0];
                    if (!firstPrepared) {
                      toast.error("Could not prepare the selected photos.");
                      return;
                    }
                    const urls = prepared.map((item) => URL.createObjectURL(item));
                    const firstPreview = urls[0];
                    if (!firstPreview) {
                      toast.error("Could not create a preview for the selected photos.");
                      return;
                    }
                    setFiles(prepared);
                    setFile(firstPrepared);
                    setPreviews(urls);
                    setPreview(firstPreview);
                  })
                  .catch((error) => toast.error((error as Error).message))
                  .finally(() => {
                    if (version === selection.current) setPreparing(false);
                  });
                e.target.value = "";
              }}
            />
          </label>
        )}
        {mode === "media" && files.length > 0 && (
          <section className="space-y-4 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold">Edit your media</h2>
              <span className="text-xs text-muted-foreground">Preview adjustments</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-sm font-semibold">
                Crop ratio
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background p-2"
                >
                  <option value="1 / 1">Square · 1:1</option>
                  <option value="4 / 5">Portrait · 4:5</option>
                  <option value="16 / 9">Landscape · 16:9</option>
                  <option value="9 / 16">Full screen · 9:16</option>
                </select>
              </label>
              <div className="space-y-1">
                <span className="block text-sm font-semibold">Rotate</span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setRotation((v) => (v - 90 + 360) % 360)}
                  >
                    ↶ 90°
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setRotation((v) => (v + 90) % 360)}
                  >
                    ↷ 90°
                  </Button>
                </div>
              </div>
            </div>
            {(
              [
                { label: "Brightness", value: brightness, set: setBrightness },
                { label: "Contrast", value: contrast, set: setContrast },
                { label: "Saturation", value: saturation, set: setSaturation },
              ] as const
            ).map((control) => (
              <label key={control.label} className="block space-y-1 text-sm font-semibold">
                <span className="flex justify-between">
                  <span>{control.label}</span>
                  <span>{control.value}%</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={control.value}
                  onChange={(e) => control.set(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </label>
            ))}
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAspectRatio("4 / 5");
                  setRotation(0);
                  setBrightness(100);
                  setContrast(100);
                  setSaturation(100);
                }}
              >
                Reset adjustments
              </Button>
            </div>
            {files.length > 1 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold">Carousel order</h3>
                {previews.map((url, index) => (
                  <div
                    key={url}
                    className="flex items-center gap-3 rounded-lg border border-border p-2"
                  >
                    <img
                      src={url}
                      alt={`Photo ${index + 1}`}
                      className="h-12 w-12 rounded-md object-cover"
                    />
                    <span className="flex-1 text-sm font-semibold">Photo {index + 1}</span>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`Move photo ${index + 1} left`}
                      disabled={index === 0}
                      onClick={() => {
                        const nextFiles = [...files];
                        const nextUrls = [...previews];
                        [nextFiles[index - 1], nextFiles[index]] = [
                          nextFiles[index]!,
                          nextFiles[index - 1]!,
                        ];
                        [nextUrls[index - 1], nextUrls[index]] = [
                          nextUrls[index]!,
                          nextUrls[index - 1]!,
                        ];
                        setFiles(nextFiles);
                        setPreviews(nextUrls);
                        setFile(nextFiles[0] ?? null);
                        setPreview(nextUrls[0] ?? null);
                      }}
                    >
                      ←
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`Move photo ${index + 1} right`}
                      disabled={index === previews.length - 1}
                      onClick={() => {
                        const nextFiles = [...files];
                        const nextUrls = [...previews];
                        [nextFiles[index + 1], nextFiles[index]] = [
                          nextFiles[index]!,
                          nextFiles[index + 1]!,
                        ];
                        [nextUrls[index + 1], nextUrls[index]] = [
                          nextUrls[index]!,
                          nextUrls[index + 1]!,
                        ];
                        setFiles(nextFiles);
                        setPreviews(nextUrls);
                        setFile(nextFiles[0] ?? null);
                        setPreview(nextUrls[0] ?? null);
                      }}
                    >
                      →
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => {
                        URL.revokeObjectURL(url);
                        const nextFiles = files.filter((_, i) => i !== index);
                        const nextUrls = previews.filter((_, i) => i !== index);
                        setFiles(nextFiles);
                        setPreviews(nextUrls);
                        setFile(nextFiles[0] ?? null);
                        setPreview(nextUrls[0] ?? null);
                      }}
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {subs.length > 0 && (
          <label className="block space-y-1">
            <span className="font-bold">Post as</span>
            <select
              value={postAs}
              onChange={(e) => setPostAs(e.target.value)}
              className="w-full rounded-xl border border-border bg-card px-4 py-3"
            >
              <option value="">My main profile</option>
              {subs.map((s) => (
                <option key={s.id} value={s.id}>
                  @{s.username}
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === "media" && files.length > 0 && (
          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div>
              <h2 className="font-extrabold">Effects</h2>
              <p className="text-xs text-muted-foreground">
                Choose a look for your photo or video. Your selection will appear on the published
                post.
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {REEL_EFFECTS.map((effect) => (
                <button
                  key={effect.id}
                  type="button"
                  disabled={busy || preparing}
                  aria-pressed={selectedEffect === effect.id}
                  onClick={() => setSelectedEffect(effect.id)}
                  className={`min-w-0 rounded-xl border-2 p-2 text-center text-xs font-bold transition ${selectedEffect === effect.id ? "border-primary bg-primary/10 text-primary" : "border-ink/20 bg-background"}`}
                >
                  <span
                    className="mx-auto mb-2 block h-10 w-full rounded-lg bg-gradient-to-br from-fuchsia-400 via-amber-300 to-sky-500"
                    style={{ filter: effect.filter }}
                  />
                  <span className="block truncate">{effect.name}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {getReelEffect(selectedEffect).description}
            </p>
          </section>
        )}
        {mode === "media" && file?.type.startsWith("video/") && (
          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div>
              <h2 className="font-extrabold">Video speed</h2>
              <p className="text-xs text-muted-foreground">Make your video slower or faster.</p>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {[0.5, 0.75, 1, 1.25, 1.5, 2, 3].map((speed) => (
                <button
                  key={speed}
                  type="button"
                  disabled={busy || preparing}
                  aria-pressed={selectedSpeed === speed}
                  onClick={() => setSelectedSpeed(speed)}
                  className={
                    "rounded-lg border-2 px-1 py-2 text-xs font-extrabold " +
                    (selectedSpeed === speed
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-ink/20 bg-background")
                  }
                >
                  {speed}x
                </button>
              ))}
            </div>
          </section>
        )}
        <textarea
          value={caption}
          onChange={(e) => updateCaption(e.target.value)}
          placeholder={mode === "text" ? "What's on your mind?" : "Write a caption…"}
          aria-label={mode === "text" ? "Post text" : "Caption"}
          disabled={busy}
          maxLength={2200}
          rows={3}
          className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus:border-primary"
        />
        {mentionMatches.length > 0 && mentionTerm !== null && (
          <div
            role="listbox"
            aria-label="Mention suggestions"
            className="-mt-3 overflow-hidden rounded-xl border-2 border-ink bg-card shadow-pop"
          >
            {mentionMatches.map((person) => (
              <button
                key={person.id}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => insertMention(person.username)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent"
              >
                <span className="font-bold">@{person.username}</span>
                {person.display_name && (
                  <span className="truncate text-sm text-muted-foreground">
                    {person.display_name}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {mode === "text" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold">Background</span>
              <span className="text-xs text-muted-foreground">
                {Array.from(caption).length} / 2200
              </span>
            </div>
            <div className="flex gap-3" role="group" aria-label="Text background">
              <Button
                variant="outline"
                size="icon"
                aria-label="Plain background"
                aria-pressed={!effectiveBackground}
                disabled={busy}
                onClick={() => setBackground(null)}
              >
                <Ban className="h-4 w-4" />
              </Button>
              {TEXT_BACKGROUNDS.map((value) => (
                <Button
                  key={value}
                  variant="outline"
                  size="icon"
                  title={`${value} background`}
                  aria-label={`${value} background`}
                  aria-pressed={effectiveBackground === value}
                  disabled={busy || !canUseTextBackground(caption)}
                  onClick={() => setBackground(value)}
                  className={`text-background-${value} ${effectiveBackground === value ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="photo-alt-text" className="font-bold">
                Photo description
              </label>
              <Button
                variant="outline"
                disabled={
                  !file ||
                  file.type.startsWith("video/") ||
                  files.length > 1 ||
                  busy ||
                  describing ||
                  preparing
                }
                onClick={describePhoto}
              >
                <Sparkles className="h-4 w-4" />
                {describing ? "Describing…" : "Generate with AI"}
              </Button>
            </div>
            <textarea
              id="photo-alt-text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              maxLength={1000}
              rows={3}
              disabled={describing || busy}
              className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
            />
            {describing && (
              <p role="status" className="text-sm text-muted-foreground">
                Generating photo description…
              </p>
            )}
            {descriptionError && (
              <p role="alert" className="text-sm text-destructive">
                {descriptionError}
              </p>
            )}
          </div>
        )}
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="font-extrabold">People and topics</h2>
          <label className="block space-y-1 text-sm font-semibold">
            Tag people
            <input
              value={taggedPeople}
              onChange={(e) => setTaggedPeople(e.target.value)}
              placeholder="Enter usernames, separated by commas"
              className="w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
            />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            Invite collaborators
            <input
              value={collaborators}
              onChange={(e) => setCollaborators(e.target.value)}
              placeholder="@username, @anotherperson"
              className="w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
            />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            Topics and hashtags
            <input
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder="e.g. Travel, #Kenya, Food"
              className="w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Tags are saved to the post and notify tagged users. Collaborators receive an invitation
            in Notifications.
          </p>
        </section>
        <section className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 className="font-extrabold">Audience</h2>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 text-sm font-bold">
            <span>
              <span className="block">😂 View Once</span>
              <span className="block text-xs font-normal text-muted-foreground">
                Each person can open this photo or video once. It stays in the normal feed.
              </span>
            </span>
            <input
              type="checkbox"
              checked={viewOnce}
              onChange={(e) => setViewOnce(e.target.checked)}
              disabled={busy || mode !== "media" || files.length !== 1}
            />
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            Who can see this post?
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers</option>
              <option value="close_friends">Close friends</option>
              <option value="only_me">Only me</option>
            </select>
          </label>
          {audience === "close_friends" && (
            <label className="block space-y-1 text-sm font-semibold">
              Close friends (followers only)
              <input
                value={closeFriendUsernames}
                onChange={(e) => setCloseFriendUsernames(e.target.value)}
                placeholder="@follower_one, @follower_two"
                className="w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
              />
              <span className="block text-xs font-normal text-muted-foreground">
                Enter usernames of people who already follow you. This list is saved when you
                publish.
              </span>
            </label>
          )}
          <div className="space-y-3 border-t border-border pt-3">
            <h3 className="text-sm font-bold">Advanced settings</h3>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Allow comments</span>
              <input
                type="checkbox"
                checked={allowComments}
                onChange={(e) => setAllowComments(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Allow remixing</span>
              <input
                type="checkbox"
                checked={allowRemix}
                onChange={(e) => setAllowRemix(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Allow sharing</span>
              <input
                type="checkbox"
                checked={allowSharing}
                onChange={(e) => setAllowSharing(e.target.checked)}
              />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Audience and interaction choices are stored with each post and enforced after database
            migration 0051 is applied.
          </p>
        </section>
        <section className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4">
          <div className="space-y-1">
            <h2 className="font-extrabold">Add a sound</h2>
            <p className="text-xs text-muted-foreground">
              Choose an approved song, voice recording, nature sound or effect from ATFUN.
            </p>
          </div>
          <select
            aria-label="Choose a sound"
            value={selectedSoundId}
            onChange={(event) => setSelectedSoundId(event.target.value)}
            disabled={busy || soundsLoading}
            className="w-full rounded-xl border-2 border-ink bg-background px-3 py-3"
          >
            <option value="">{soundsLoading ? "Loading sounds…" : "No sound selected"}</option>
            {availableSounds.map((sound) => (
              <option key={sound.id} value={sound.id}>
                {sound.title} · {sound.sound_type}
              </option>
            ))}
          </select>
          {selectedSound && (
            <div className="space-y-2 rounded-xl bg-accent/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-bold">{selectedSound.title}</span>
                <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wide">
                  {selectedSound.is_original ? "Original sound" : selectedSound.sound_type}
                </span>
              </div>
              {selectedSoundUrl ? (
                <audio controls preload="none" src={selectedSoundUrl} className="w-full" />
              ) : (
                <p className="text-xs text-muted-foreground">Preparing sound preview…</p>
              )}
              <button
                type="button"
                onClick={() => setSelectedSoundId("")}
                disabled={busy}
                className="text-xs font-bold text-primary underline underline-offset-2"
              >
                Remove sound
              </button>
            </div>
          )}
          {!soundsLoading && availableSounds.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No approved sounds are available yet. Upload a sound in Menu → Music Studio; it will
              appear here after review.
            </p>
          )}
        </section>
        <div className="space-y-2">
          <span className="font-bold">Music attribution (optional)</span>
          <input
            aria-label="Track title"
            placeholder="Song or track title"
            value={musicTitle}
            onChange={(e) => setMusicTitle(e.target.value.slice(0, 120))}
            maxLength={120}
            disabled={busy}
            className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
          />
          <input
            aria-label="Artist name"
            placeholder="Artist"
            value={musicArtist}
            onChange={(e) => setMusicArtist(e.target.value.slice(0, 120))}
            maxLength={120}
            disabled={busy}
            className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
          />
          <p className="text-xs text-muted-foreground">
            Credit only — this does not upload or play music.
          </p>
        </div>
        <label className="block space-y-2">
          <span className="flex items-center gap-2 font-bold">
            <MapPin className="h-4 w-4" />
            Add location
          </span>
          <input
            aria-label="Post location"
            placeholder="City or place"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={120}
            disabled={busy}
            className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
          />
        </label>
        {draftRestored && (
          <p role="status" className="text-sm text-muted-foreground">
            Your saved text draft was restored. Selected media is not stored in drafts.
          </p>
        )}
        {draftSavedAt && !draftRestored && (
          <p className="text-xs text-muted-foreground">
            Draft saved {new Date(draftSavedAt).toLocaleString()} on this device.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={busy || preparing || describing || (!caption.trim() && !altText.trim())}
            onClick={saveDraft}
          >
            Save text draft
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={busy || preparing || describing}
            onClick={clearComposer}
          >
            Clear composer
          </Button>
        </div>
        <Button
          variant="pop"
          className="h-12 w-full text-base"
          disabled={
            (mode === "media" ? files.length === 0 : !caption.trim()) ||
            busy ||
            describing ||
            preparing
          }
          onClick={submit}
        >
          {busy ? "Sharing…" : "Share"}
        </Button>
      </main>
      <nav
        aria-label="Create bottom navigation"
        className="fixed inset-x-0 bottom-0 z-[100] h-[calc(56px+env(safe-area-inset-bottom))] bg-blue-700 pb-[env(safe-area-inset-bottom)]"
      />
    </div>
  );
}
