import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Pause,
  Play,
  Send,
  Trash2,
  X,
  BookmarkPlus,
  Vote,
  HelpCircle,
  MessageCircleQuestion,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMediaUrl, type Profile } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type StorySticker = {
  id: string;
  story_id: string;
  owner_id: string;
  kind: "poll" | "quiz" | "question";
  prompt: string;
  options: string[];
  correct_option: number | null;
};
type StoryStickerResponse = {
  sticker_id: string;
  user_id?: string;
  choice_index: number | null;
  answer: string | null;
  created_at?: string;
};
type Story = {
  id: string;
  user_id: string;
  media_path: string;
  media_type: "image" | "video";
  caption: string | null;
  created_at: string;
  expires_at: string;
  profiles: Profile | null;
  seen?: boolean;
};
type StoryRow = Omit<Story, "profiles" | "seen">;
type StoryViewRow = { story_id: string };
const REACTIONS = ["❤️", "😂", "🔥", "👏", "😮", "😢"];
const pendingStorySchemaClient = supabase as any;

function StoryItem({
  story,
  count,
  isMine,
  isSeen,
  onOpen,
}: {
  story: Story;
  count: number;
  isMine: boolean;
  isSeen: boolean;
  onOpen: () => void;
}) {
  const { data: media } = useMediaUrl(story.media_path);
  const label = isMine
    ? "Your story"
    : story.profiles?.display_name || story.profiles?.username || "member";

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-[78px] shrink-0 flex-col items-center gap-1.5 text-center"
      aria-label={`View ${count} stories by ${label}`}
    >
      <span className="block h-[68px] w-[68px] rounded-full border-[4px] border-[#1877f2] p-[2px]">
        <span className="relative block h-full w-full overflow-hidden rounded-full bg-background">
          {media ? (
            story.media_type === "video" ? (
              <span className="relative block h-full w-full overflow-hidden rounded-full bg-black">
                <video
                  src={media}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full rounded-full object-cover"
                  aria-hidden="true"
                />
                <Play className="absolute inset-0 m-auto h-5 w-5 fill-white text-white drop-shadow" />
              </span>
            ) : (
              <img
                src={media}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full rounded-full object-cover"
              />
            )
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-sky-500 text-white">
              <Camera className="h-6 w-6" />
            </span>
          )}
        </span>
      </span>
      <span className="w-full truncate text-[11px] font-bold leading-[15px]">{label}</span>
    </button>
  );
}

function StoryViewer({
  stories,
  index,
  viewerId,
  onChange,
  onClose,
}: {
  stories: Story[];
  index: number;
  viewerId: string;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const story = stories[index] ?? null;
  const { data: media } = useMediaUrl(story?.media_path);
  const [stickerAnswer, setStickerAnswer] = useState("");
  const [stickerBusy, setStickerBusy] = useState(false);
  const { data: stickers = [] } = useQuery<StorySticker[]>({
    queryKey: ["story-stickers", story?.id],
    enabled: !!story?.id,
    queryFn: async () => {
      if (!story) return [];
      const { data, error } = await pendingStorySchemaClient
        .from("story_stickers")
        .select("*")
        .eq("story_id", story.id)
        .order("created_at");
      if (error) throw error;
      const rows = (data ?? []) as Array<Omit<StorySticker, "options"> & { options: unknown }>;
      return rows.map((row) => ({
        ...row,
        options: Array.isArray(row.options)
          ? row.options.filter((option): option is string => typeof option === "string")
          : [],
      }));
    },
  });
  const { data: myStickerResponses = [] } = useQuery<StoryStickerResponse[]>({
    queryKey: [
      "story-sticker-responses",
      story?.id,
      viewerId,
      stickers.map((item) => item.id).join(","),
    ],
    enabled: !!story?.id,
    queryFn: async () => {
      const { data, error } = await pendingStorySchemaClient
        .from("story_sticker_responses")
        .select("sticker_id,choice_index,answer")
        .eq("user_id", viewerId)
        .in(
          "sticker_id",
          stickers.map((item) => item.id),
        );
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: ownerStickerResponses = [] } = useQuery<StoryStickerResponse[]>({
    queryKey: [
      "story-sticker-owner-responses",
      story?.id,
      stickers.map((item) => item.id).join(","),
    ],
    enabled: !!story?.id && story.user_id === viewerId && stickers.length > 0,
    queryFn: async () => {
      const { data, error } = await pendingStorySchemaClient
        .from("story_sticker_responses")
        .select("sticker_id,user_id,choice_index,answer,created_at")
        .in(
          "sticker_id",
          stickers.map((item) => item.id),
        )
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });
  const qc = useQueryClient();
  const [views, setViews] = useState(0);
  const [replies, setReplies] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [interactionActive, setInteractionActive] = useState(false);
  const [myReaction, setMyReaction] = useState<string | null>(null);
  const [reacting, setReacting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [videoPaused, setVideoPaused] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [mediaFull, setMediaFull] = useState(false);
  const [photoPaused, setPhotoPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const resumeVideoOnVisible = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const onChangeRef = useRef(onChange);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onChangeRef.current = onChange;
    onCloseRef.current = onClose;
  }, [onChange, onClose]);

  useEffect(() => {
    const syncVisibility = () => {
      const hidden = document.visibilityState !== "visible";
      setPageHidden(hidden);
      const video = videoRef.current;
      if (!video) return;
      if (hidden) {
        resumeVideoOnVisible.current = !video.paused;
        if (!video.paused) {
          video.pause();
          setVideoPaused(true);
        }
      } else if (resumeVideoOnVisible.current) {
        resumeVideoOnVisible.current = false;
        void video
          .play()
          .then(() => setVideoPaused(false))
          .catch(() => setVideoPaused(true));
      }
    };
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (pageHidden && video && !video.paused) {
      resumeVideoOnVisible.current = true;
      video.pause();
      setVideoPaused(true);
    }
  }, [pageHidden, story?.id, media]);

  useEffect(() => {
    if (!story) return;
    let active = true;
    setMyReaction(null);
    setViews(0);
    setReplies(0);
    setReplyText("");
    setVideoPaused(false);
    resumeVideoOnVisible.current = false;
    setVideoProgress(0);
    setPhotoPaused(false);
    setMediaFull(false);
    void (async () => {
      const { error } = await pendingStorySchemaClient
        .from("story_views")
        .insert({ story_id: story.id, viewer_id: viewerId });
      if (error && error.code !== "23505")
        console.warn("Story view could not be recorded", error.message);
      if (story.user_id === viewerId) {
        const [{ count: viewCount, error: viewError }, { count: replyCount, error: replyError }] =
          await Promise.all([
            pendingStorySchemaClient
              .from("story_views")
              .select("story_id", { count: "exact", head: true })
              .eq("story_id", story.id),
            pendingStorySchemaClient
              .from("story_replies")
              .select("id", { count: "exact", head: true })
              .eq("story_id", story.id),
          ]);
        if (active && !viewError) setViews(viewCount ?? 0);
        if (active && !replyError) setReplies(replyCount ?? 0);
      }
    })();
    void pendingStorySchemaClient
      .from("story_reactions")
      .select("emoji")
      .eq("story_id", story.id)
      .eq("user_id", viewerId)
      .maybeSingle()
      .then(({ data }: { data: { emoji: string } | null }) => {
        if (active) setMyReaction(data?.emoji ?? null);
      });
    return () => {
      active = false;
    };
  }, [story?.id, viewerId, story?.user_id]);

  useEffect(() => {
    if (
      !story ||
      story.media_type !== "image" ||
      photoPaused ||
      pageHidden ||
      interactionActive ||
      stickerBusy ||
      sendingReply ||
      reacting
    )
      return;
    const timer = window.setTimeout(() => {
      if (index < stories.length - 1) onChangeRef.current(index + 1);
      else onCloseRef.current();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [
    story?.id,
    story?.media_type,
    photoPaused,
    pageHidden,
    interactionActive,
    stickerBusy,
    sendingReply,
    reacting,
    index,
    stories.length,
  ]);

  async function sendReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = replyText.trim();
    if (!story || !body || sendingReply || story.user_id === viewerId) return;
    setSendingReply(true);
    try {
      const { error } = await pendingStorySchemaClient
        .from("story_replies")
        .insert({ story_id: story.id, sender_id: viewerId, body });
      if (error) throw error;
      setReplyText("");
      toast.success("Story reply sent");
    } catch (error) {
      toast.error((error as Error).message || "Could not send story reply.");
    } finally {
      setSendingReply(false);
    }
  }

  async function addSticker(kind: "poll" | "quiz" | "question") {
    if (!story || story.user_id !== viewerId) return;
    const prompt = window
      .prompt(
        kind === "poll"
          ? "Poll question:"
          : kind === "quiz"
            ? "Quiz question:"
            : "Question sticker prompt:",
      )
      ?.trim()
      .slice(0, 180);
    if (!prompt) return;
    let options: string[] = [];
    let correctOption: number | null = null;
    if (kind !== "question") {
      options = (window.prompt("Enter 2–4 answer choices separated by |") ?? "")
        .split("|")
        .map((value) => value.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 4);
      if (options.length < 2) {
        toast.error("Add at least two answer choices.");
        return;
      }
      if (kind === "quiz") {
        const answer = Number(window.prompt(`Which choice is correct? Enter 1–${options.length}`));
        if (!Number.isInteger(answer) || answer < 1 || answer > options.length) {
          toast.error("Choose a valid correct answer number.");
          return;
        }
        correctOption = answer - 1;
      }
    }
    setStickerBusy(true);
    const { error } = await pendingStorySchemaClient.from("story_stickers").insert({
      story_id: story.id,
      owner_id: viewerId,
      kind,
      prompt,
      options,
      correct_option: correctOption,
    });
    setStickerBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["story-stickers", story.id] });
    toast.success("Interactive sticker added");
  }

  async function answerSticker(
    sticker: StorySticker,
    choiceIndex: number | null,
    answer: string | null,
  ) {
    if (!story || story.user_id === viewerId || stickerBusy) return;
    setStickerBusy(true);
    const { error } = await pendingStorySchemaClient
      .from("story_sticker_responses")
      .upsert(
        { sticker_id: sticker.id, user_id: viewerId, choice_index: choiceIndex, answer },
        { onConflict: "sticker_id,user_id" },
      );
    setStickerBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setStickerAnswer("");
    await qc.invalidateQueries({ queryKey: ["story-sticker-responses", story.id, viewerId] });
    toast.success(sticker.kind === "question" ? "Answer sent" : "Vote recorded");
  }

  async function saveHighlight() {
    if (!story || story.user_id !== viewerId) return;
    const title = window
      .prompt(
        "Name this highlight (up to 30 characters):",
        story.caption?.slice(0, 30) || "Highlights",
      )
      ?.trim()
      .slice(0, 30);
    if (!title) return;
    const extension =
      story.media_path
        .split(".")
        .pop()
        ?.replace(/[^a-z0-9]/gi, "") || (story.media_type === "video" ? "mp4" : "jpg");
    const destination = `${viewerId}/highlights/${crypto.randomUUID()}.${extension}`;
    try {
      const { error: copyError } = await supabase.storage
        .from("media")
        .copy(story.media_path, destination);
      if (copyError) throw copyError;
      const { error } = await pendingStorySchemaClient.from("story_highlights").insert({
        user_id: viewerId,
        title,
        media_path: destination,
        media_type: story.media_type,
      });
      if (error) {
        await supabase.storage.from("media").remove([destination]);
        throw error;
      }
      await qc.invalidateQueries({ queryKey: ["story-highlights", viewerId] });
      toast.success("Added to profile highlights");
    } catch (error) {
      toast.error((error as Error).message || "Could not save this highlight.");
    }
  }

  async function deleteStory() {
    if (!story || story.user_id !== viewerId || deleting) return;
    if (!window.confirm("Delete this story? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const { error } = await pendingStorySchemaClient
        .from("stories")
        .delete()
        .eq("id", story.id)
        .eq("user_id", viewerId);
      if (error) throw error;
      const { error: storageError } = await supabase.storage
        .from("media")
        .remove([story.media_path]);
      await qc.invalidateQueries({ queryKey: ["stories", viewerId] });
      onClose();
      if (storageError) toast.warning("Story deleted, but its media cleanup will need retrying.");
      else toast.success("Story deleted.");
    } catch (error) {
      toast.error((error as Error).message || "Could not delete story.");
    } finally {
      setDeleting(false);
    }
  }

  async function react(emoji: string) {
    if (!story || reacting || story.user_id === viewerId) return;
    setReacting(true);
    try {
      if (myReaction === emoji) {
        const { error } = await pendingStorySchemaClient
          .from("story_reactions")
          .delete()
          .eq("story_id", story.id)
          .eq("user_id", viewerId);
        if (error) throw error;
        setMyReaction(null);
        toast.success("Reaction removed");
      } else {
        if (myReaction) {
          const { error: deleteError } = await pendingStorySchemaClient
            .from("story_reactions")
            .delete()
            .eq("story_id", story.id)
            .eq("user_id", viewerId);
          if (deleteError) throw deleteError;
        }
        const { error } = await pendingStorySchemaClient
          .from("story_reactions")
          .insert({ story_id: story.id, user_id: viewerId, emoji });
        if (error) throw error;
        setMyReaction(emoji);
        toast.success("Reaction sent");
      }
    } catch (error) {
      toast.error((error as Error).message || "Could not send reaction.");
    } finally {
      setReacting(false);
      await qc.invalidateQueries({ queryKey: ["stories", viewerId] });
    }
  }

  return (
    <Dialog open={!!story} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="h-[100dvh] w-screen max-w-none overflow-hidden rounded-none border-0 bg-black p-0 text-white sm:rounded-none">
        <DialogTitle className="sr-only">ATFUN story</DialogTitle>
        {story && (
          <div className="relative flex h-full w-full flex-col items-center justify-center">
            <style>{`@keyframes atfun-story-progress { from { width: 0%; } to { width: 100%; } }`}</style>
            {!mediaFull && (
              <div
                className="absolute left-3 right-3 top-4 z-10 flex gap-1"
                aria-label={`Story ${index + 1} of ${stories.length}`}
              >
                {stories.map((s, i) => (
                  <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                    <span
                      className="block h-full rounded-full bg-white"
                      style={
                        i < index
                          ? { width: "100%" }
                          : i === index && story.media_type === "image"
                            ? {
                                width: "0%",
                                animation: "atfun-story-progress 5s linear forwards",
                                animationPlayState: photoPaused ? "paused" : "running",
                              }
                            : {
                                width:
                                  i === index && story.media_type === "video"
                                    ? `${videoProgress}%`
                                    : "0%",
                              }
                      }
                    />
                  </span>
                ))}
              </div>
            )}
            {!mediaFull && (
              <div className="absolute left-4 top-8 z-10 flex items-center gap-2">
                {story.profiles && <UserAvatar profile={story.profiles} size={34} />}
                <span className="font-bold">{story.profiles?.username ?? "member"}</span>
                <span className="text-xs text-white/70">
                  {new Date(story.created_at).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}
            {!mediaFull && story.user_id === viewerId && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-36 top-7 z-10 text-white hover:bg-white/15"
                  onClick={() => void saveHighlight()}
                  aria-label="Add story to highlights"
                >
                  <BookmarkPlus className="h-5 w-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-24 top-7 z-10 text-white hover:bg-white/15"
                  onClick={() => void deleteStory()}
                  disabled={deleting}
                  aria-label="Delete this story"
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </>
            )}
            {!mediaFull && story.media_type === "image" && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-14 top-7 z-10 text-white hover:bg-white/15"
                onClick={() => setPhotoPaused((paused) => !paused)}
                aria-label={photoPaused ? "Resume story" : "Pause story"}
              >
                {photoPaused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              </Button>
            )}
            {!mediaFull && story.media_type === "video" && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-14 top-7 z-10 text-white hover:bg-white/15"
                onClick={() => {
                  const video = videoRef.current;
                  if (!video) return;
                  if (video.paused) {
                    void video.play();
                    setVideoPaused(false);
                  } else {
                    video.pause();
                    setVideoPaused(true);
                  }
                }}
                aria-label={videoPaused ? "Resume story video" : "Pause story video"}
              >
                {videoPaused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              </Button>
            )}
            {!mediaFull && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-3 top-7 z-10 text-white"
                onClick={onClose}
                aria-label="Close story"
              >
                <X />
              </Button>
            )}
            {media &&
              (story.media_type === "video" ? (
                <video
                  ref={videoRef}
                  key={story.id}
                  src={media}
                  autoPlay
                  muted
                  controls
                  playsInline
                  className={
                    mediaFull
                      ? "h-[100dvh] w-screen max-h-[100dvh] max-w-screen object-contain"
                      : "max-h-full max-w-full object-contain"
                  }
                  onClick={() => setMediaFull((full) => !full)}
                  onTimeUpdate={(event) => {
                    const video = event.currentTarget;
                    if (Number.isFinite(video.duration) && video.duration > 0)
                      setVideoProgress(Math.min(100, (video.currentTime / video.duration) * 100));
                  }}
                  onEnded={() => {
                    setVideoProgress(100);
                    if (index < stories.length - 1) onChange(index + 1);
                    else onClose();
                  }}
                />
              ) : (
                <img
                  src={media}
                  alt={story.caption || "Story"}
                  className={
                    mediaFull
                      ? "h-[100dvh] w-screen max-h-[100dvh] max-w-screen object-contain"
                      : "max-h-full max-w-full object-contain"
                  }
                  onClick={() => setMediaFull((full) => !full)}
                />
              ))}
            {!mediaFull && (
              <>
                <button
                  className="absolute inset-y-20 left-0 z-[2] w-1/4"
                  aria-label="Previous story"
                  onClick={() => (index > 0 ? onChange(index - 1) : onClose())}
                />
                <button
                  className="absolute inset-y-20 right-0 z-[2] w-1/4"
                  aria-label="Next story"
                  onClick={() => (index < stories.length - 1 ? onChange(index + 1) : onClose())}
                />
              </>
            )}
            {!mediaFull && story.user_id === viewerId && (
              <div className="absolute left-3 right-3 top-16 z-[4] flex flex-wrap justify-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={stickerBusy}
                  onClick={() => void addSticker("poll")}
                >
                  <Vote className="mr-1 h-3.5 w-3.5" />
                  Poll
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={stickerBusy}
                  onClick={() => void addSticker("quiz")}
                >
                  <HelpCircle className="mr-1 h-3.5 w-3.5" />
                  Quiz
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={stickerBusy}
                  onClick={() => void addSticker("question")}
                >
                  <MessageCircleQuestion className="mr-1 h-3.5 w-3.5" />
                  Question
                </Button>
              </div>
            )}
            {!mediaFull && stickers.length > 0 && (
              <div className="absolute left-4 right-4 top-1/2 z-[4] max-h-[38dvh] -translate-y-1/2 space-y-2 overflow-y-auto">
                {stickers.map((sticker) => {
                  const response = myStickerResponses.find(
                    (item) => item.sticker_id === sticker.id,
                  );
                  return (
                    <div
                      key={sticker.id}
                      className="mx-auto max-w-sm rounded-2xl bg-white/95 p-3 text-center text-black shadow-xl"
                    >
                      <p className="mb-2 text-sm font-bold">{sticker.prompt}</p>
                      {sticker.kind === "question" ? (
                        story.user_id === viewerId ? (
                          <div className="space-y-2 text-left">
                            <p className="text-xs font-semibold text-slate-600">
                              {
                                ownerStickerResponses.filter(
                                  (item) => item.sticker_id === sticker.id,
                                ).length
                              }{" "}
                              answers
                            </p>
                            {ownerStickerResponses
                              .filter((item) => item.sticker_id === sticker.id && item.answer)
                              .map((item) => (
                                <p
                                  key={item.user_id}
                                  className="rounded-lg bg-slate-100 p-2 text-sm text-slate-800"
                                >
                                  {item.answer}
                                </p>
                              ))}
                            {ownerStickerResponses.every(
                              (item) => item.sticker_id !== sticker.id,
                            ) && <p className="text-xs text-slate-500">No answers yet.</p>}
                          </div>
                        ) : response?.answer ? (
                          <p className="rounded-lg bg-slate-100 p-2 text-left text-sm text-slate-800">
                            Your answer: {response.answer}
                          </p>
                        ) : (
                          <form
                            onSubmit={(event) => {
                              event.preventDefault();
                              if (stickerAnswer.trim())
                                void answerSticker(
                                  sticker,
                                  null,
                                  stickerAnswer.trim().slice(0, 500),
                                );
                            }}
                            className="flex gap-2"
                          >
                            <input
                              value={stickerAnswer}
                              onChange={(event) =>
                                setStickerAnswer(event.target.value.slice(0, 500))
                              }
                              onFocus={() => setInteractionActive(true)}
                              onBlur={() => setInteractionActive(false)}
                              maxLength={500}
                              placeholder="Your answer…"
                              className="min-w-0 flex-1 rounded-lg border px-2 py-2 text-sm"
                            />
                            <Button
                              size="sm"
                              type="submit"
                              disabled={!stickerAnswer.trim() || stickerBusy}
                            >
                              Send
                            </Button>
                          </form>
                        )
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {sticker.options.map((option, choice) => (
                            <button
                              key={choice}
                              disabled={story.user_id === viewerId || stickerBusy || !!response}
                              onClick={() => void answerSticker(sticker, choice, null)}
                              className={`rounded-lg border px-2 py-2 text-xs font-semibold ${response?.choice_index === choice ? "border-primary bg-primary/15" : "border-slate-300 bg-white"}`}
                            >
                              {option}
                              {sticker.kind === "quiz" &&
                              response &&
                              response.choice_index === choice
                                ? choice === sticker.correct_option
                                  ? " ✓"
                                  : " ✕"
                                : ""}
                            </button>
                          ))}
                        </div>
                      )}
                      {story.user_id === viewerId && sticker.kind !== "question" && (
                        <p className="mt-2 text-xs text-slate-600">
                          {
                            ownerStickerResponses.filter((item) => item.sticker_id === sticker.id)
                              .length
                          }{" "}
                          votes
                          {sticker.kind === "quiz" && sticker.correct_option !== null
                            ? ` · Correct answer: ${sticker.options[sticker.correct_option] ?? ""}`
                            : ""}
                        </p>
                      )}
                      {response && (
                        <p className="mt-2 text-xs text-slate-600">
                          {sticker.kind === "question"
                            ? "Your answer was sent"
                            : sticker.kind === "quiz"
                              ? response.choice_index === sticker.correct_option
                                ? "Correct answer!"
                                : "Thanks for playing!"
                              : "Your vote is recorded"}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {!mediaFull && story.caption && (
              <p className="absolute bottom-24 z-[3] max-w-[90%] text-center text-base font-medium drop-shadow">
                {story.caption}
              </p>
            )}
            {!mediaFull &&
              (story.user_id === viewerId ? (
                <p className="absolute bottom-8 left-5 z-[4] text-sm text-white/90">
                  👁 {views} views · {replies} replies
                </p>
              ) : (
                <div className="absolute bottom-4 left-3 right-3 z-[4] space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    {REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        disabled={reacting}
                        onClick={() => void react(emoji)}
                        aria-label={`React ${emoji}`}
                        aria-pressed={myReaction === emoji}
                        className={`rounded-full px-2 py-2 text-xl ${myReaction === emoji ? "bg-white/30 ring-2 ring-white" : "bg-black/40"}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <form onSubmit={sendReply} className="flex items-center gap-2">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value.slice(0, 500))}
                      onFocus={() => setInteractionActive(true)}
                      onBlur={() => setInteractionActive(false)}
                      maxLength={500}
                      placeholder="Reply to story…"
                      aria-label="Reply to story"
                      className="min-w-0 flex-1 rounded-full border border-white/40 bg-black/60 px-4 py-3 text-sm text-white placeholder:text-white/70"
                    />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      disabled={!replyText.trim() || sendingReply}
                      aria-label="Send story reply"
                      className="shrink-0 text-white"
                    >
                      <Send className="h-5 w-5" />
                    </Button>
                  </form>
                </div>
              ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function StoryRail({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionOne, setPollOptionOne] = useState("");
  const [pollOptionTwo, setPollOptionTwo] = useState("");
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [quizQuestion, setQuizQuestion] = useState("");
  const [quizOptionOne, setQuizOptionOne] = useState("");
  const [quizOptionTwo, setQuizOptionTwo] = useState("");
  const [quizOptionThree, setQuizOptionThree] = useState("");
  const [quizCorrect, setQuizCorrect] = useState("0");
  const {
    data: stories = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Story[]>({
    queryKey: ["stories", userId],
    queryFn: async () => {
      // Fetch stories and profiles separately so a missing/stale PostgREST
      // relationship cache cannot break the entire Stories rail.
      const { data: rows, error: storyError } = await pendingStorySchemaClient
        .from("stories")
        .select("id, user_id, media_path, media_type, caption, created_at, expires_at")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: true });
      if (storyError) throw storyError;
      const storyRows = (rows ?? []) as StoryRow[];
      const storyIds = storyRows.map((story) => story.id);
      const { data: viewedRows, error: viewsError } =
        storyIds.length > 0
          ? await pendingStorySchemaClient
              .from("story_views")
              .select("story_id")
              .eq("viewer_id", userId)
              .in("story_id", storyIds)
          : { data: [] as StoryViewRow[], error: null };
      if (viewsError) throw viewsError;
      const viewRows = (viewedRows ?? []) as StoryViewRow[];
      const viewedIds = new Set(viewRows.map((view) => view.story_id));
      const ownerIds = [...new Set<string>(storyRows.map((story) => story.user_id))];
      let profilesById = new Map<string, Profile>();
      if (ownerIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .in("id", ownerIds);
        if (profileError) throw profileError;
        profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile as Profile]));
      }
      return storyRows.map((story) => ({
        ...story,
        profiles: profilesById.get(story.user_id) ?? null,
        seen: viewedIds.has(story.id),
      }));
    },
    refetchInterval: 60_000,
  });
  const owners = Array.from(new Map(stories.map((s) => [s.user_id, s])).values()).sort((a, b) =>
    a.user_id === userId
      ? -1
      : b.user_id === userId
        ? 1
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  async function addStory(file: File) {
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast.error("Choose an image or video.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Stories must be 50 MB or smaller.");
      return;
    }
    setUploading(true);
    let path: string | null = null;
    try {
      const extensions: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
        "video/mp4": "mp4",
        "video/webm": "webm",
        "video/quicktime": "mov",
      };
      const extension = extensions[file.type];
      if (!extension) throw new Error("This image or video format is not supported.");
      path = `${userId}/stories/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(path, file, { contentType: file.type });
      if (uploadError) throw uploadError;
      const pollOptions = [pollOptionOne.trim(), pollOptionTwo.trim()].filter(Boolean);
      const quizOptions = [
        quizOptionOne.trim(),
        quizOptionTwo.trim(),
        quizOptionThree.trim(),
      ].filter(Boolean);
      if (pollQuestion.trim() && pollOptions.length !== 2)
        throw new Error("Add both poll options or clear the poll question.");
      if (quizQuestion.trim() && quizOptions.length !== 3)
        throw new Error("Add all three quiz choices or clear the quiz question.");
      const { data: storyRow, error } = await pendingStorySchemaClient
        .from("stories")
        .insert({
          user_id: userId,
          media_path: path,
          media_type: file.type.startsWith("video/") ? "video" : "image",
          caption: caption.trim() || null,
        })
        .select("id")
        .single();
      if (error) throw error;
      const stickers = [
        ...(pollQuestion.trim()
          ? [
              {
                kind: "poll" as const,
                prompt: pollQuestion.trim(),
                options: pollOptions,
                correct_option: null,
              },
            ]
          : []),
        ...(questionPrompt.trim()
          ? [
              {
                kind: "question" as const,
                prompt: questionPrompt.trim(),
                options: [],
                correct_option: null,
              },
            ]
          : []),
        ...(quizQuestion.trim()
          ? [
              {
                kind: "quiz" as const,
                prompt: quizQuestion.trim(),
                options: quizOptions,
                correct_option: Number(quizCorrect),
              },
            ]
          : []),
      ];
      let stickerSaveFailed = false;
      if (stickers.length > 0) {
        const { error: stickerError } = await pendingStorySchemaClient
          .from("story_stickers")
          .insert(
            stickers.map((sticker) => ({ story_id: storyRow.id, owner_id: userId, ...sticker })),
          );
        stickerSaveFailed = !!stickerError;
      }
      setCaption("");
      setPollQuestion("");
      setPollOptionOne("");
      setPollOptionTwo("");
      setQuestionPrompt("");
      setQuizQuestion("");
      setQuizOptionOne("");
      setQuizOptionTwo("");
      setQuizOptionThree("");
      setQuizCorrect("0");
      setSelectedFile(null);
      setComposerOpen(false);
      await qc.invalidateQueries({ queryKey: ["stories", userId] });
      if (stickerSaveFailed)
        toast.warning("Story shared, but one or more stickers could not be saved.");
      else toast.success("Story shared for 24 hours.");
    } catch (error) {
      if (path) await supabase.storage.from("media").remove([path]);
      toast.error((error as Error).message || "Could not share story.");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <section aria-label="Stories" className="mb-0 bg-background">
      <div className="flex items-start gap-[9px] overflow-x-auto bg-background px-3 pb-[14px] pt-[10px] text-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          disabled={uploading}
          className="flex w-[78px] shrink-0 flex-col items-center gap-1.5 text-center"
          aria-label="Create story"
        >
          <span className="flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full border-[3px] border-[#1687f8] bg-[#1687f8] p-0 text-white shadow-[0_0_0_2px_rgba(22,135,248,0.2)]">
            <Plus aria-hidden="true" className="block h-8 w-8 shrink-0 stroke-[3.5]" />
          </span>
          <span className="w-full truncate text-[11px] font-medium leading-[15px]">
            {uploading ? "Uploading…" : "Create story"}
          </span>
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Choose story photo"
          disabled={uploading}
          onChange={(e) => {
            setSelectedFile(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
        <input
          ref={videoInput}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          aria-label="Choose story video"
          disabled={uploading}
          onChange={(e) => {
            setSelectedFile(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
        {owners.map((story) => (
          <StoryItem
            key={story.user_id}
            story={story}
            count={stories.filter((item) => item.user_id === story.user_id).length}
            isMine={story.user_id === userId}
            isSeen={
              story.user_id !== userId &&
              stories.filter((item) => item.user_id === story.user_id).every((item) => item.seen)
            }
            onOpen={() =>
              setSelectedIndex(stories.findIndex((item) => item.user_id === story.user_id))
            }
          />
        ))}
        {!isLoading && !isError && stories.length === 0 && (
          <p role="status" className="self-center text-xs text-muted-foreground">
            No stories yet.
          </p>
        )}
        {isLoading && (
          <p role="status" className="self-center text-xs text-muted-foreground">
            Loading stories…
          </p>
        )}
        {isError && (
          <div role="alert" className="max-w-[220px] self-center text-xs text-destructive">
            <p>
              Stories couldn’t load
              {error instanceof Error && error.message ? `: ${error.message}` : "."}
            </p>
            <button className="mt-1 font-semibold underline" onClick={() => void refetch()}>
              Try again
            </button>
          </div>
        )}
      </div>
      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-24px)] max-w-lg overflow-y-auto">
          <DialogTitle>Create story</DialogTitle>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (selectedFile) void addStory(selectedFile);
            }}
          >
            <p className="text-sm text-muted-foreground">
              Photos play for 5 seconds; videos play for their available duration. Stories disappear
              after 24 hours.
            </p>
            {previewUrl &&
              (selectedFile?.type.startsWith("video/") ? (
                <video
                  src={previewUrl}
                  controls
                  muted
                  playsInline
                  className="max-h-64 w-full rounded-xl object-contain"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt="Story preview"
                  className="max-h-64 w-full rounded-xl object-contain"
                />
              ))}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => input.current?.click()}
              >
                Add photo
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => videoInput.current?.click()}
              >
                Add video
              </Button>
              {selectedFile && (
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                  {selectedFile.name}
                </span>
              )}
            </div>
            <label className="block space-y-1 text-sm font-semibold">
              Story caption (optional)
              <textarea
                value={caption}
                onChange={(event) => setCaption(event.target.value.slice(0, 220))}
                maxLength={220}
                rows={2}
                placeholder="Add a thought to your story…"
                className="w-full rounded-xl border border-input bg-background px-3 py-2 font-normal"
              />
            </label>
            <section className="my-2.5 space-y-2 rounded-xl border border-border p-3">
              <b>📊 Add a poll (optional)</b>
              <p className="text-xs text-muted-foreground">
                Ask a question and let viewers choose one answer.
              </p>
              <input
                value={pollQuestion}
                onChange={(event) => setPollQuestion(event.target.value.slice(0, 100))}
                maxLength={100}
                placeholder="Ask your followers…"
                className="w-full rounded-lg border border-input bg-background px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={pollOptionOne}
                  onChange={(event) => setPollOptionOne(event.target.value.slice(0, 40))}
                  maxLength={40}
                  placeholder="Option 1"
                  className="min-w-0 rounded-lg border border-input bg-background px-3 py-2"
                />
                <input
                  value={pollOptionTwo}
                  onChange={(event) => setPollOptionTwo(event.target.value.slice(0, 40))}
                  maxLength={40}
                  placeholder="Option 2"
                  className="min-w-0 rounded-lg border border-input bg-background px-3 py-2"
                />
              </div>
            </section>
            <section className="my-2.5 space-y-2 rounded-xl border border-border p-3">
              <b>💬 Add a question sticker (optional)</b>
              <p className="text-xs text-muted-foreground">
                Invite viewers to send a written response to your story.
              </p>
              <input
                value={questionPrompt}
                onChange={(event) => setQuestionPrompt(event.target.value.slice(0, 120))}
                maxLength={120}
                placeholder="Ask me anything…"
                className="w-full rounded-lg border border-input bg-background px-3 py-2"
              />
            </section>
            <section className="my-2.5 space-y-2 rounded-xl border border-border p-3">
              <b>🧠 Add a quiz (optional)</b>
              <p className="text-xs text-muted-foreground">
                Challenge viewers with one question, three choices and one correct answer.
              </p>
              <input
                value={quizQuestion}
                onChange={(event) => setQuizQuestion(event.target.value.slice(0, 120))}
                maxLength={120}
                placeholder="Ask a quiz question…"
                className="w-full rounded-lg border border-input bg-background px-3 py-2"
              />
              <div className="grid gap-2">
                <input
                  value={quizOptionOne}
                  onChange={(event) => setQuizOptionOne(event.target.value.slice(0, 60))}
                  maxLength={60}
                  placeholder="Choice 1"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
                <input
                  value={quizOptionTwo}
                  onChange={(event) => setQuizOptionTwo(event.target.value.slice(0, 60))}
                  maxLength={60}
                  placeholder="Choice 2"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
                <input
                  value={quizOptionThree}
                  onChange={(event) => setQuizOptionThree(event.target.value.slice(0, 60))}
                  maxLength={60}
                  placeholder="Choice 3"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
              </div>
              <label className="block space-y-1 text-sm font-semibold">
                Correct answer
                <select
                  value={quizCorrect}
                  onChange={(event) => setQuizCorrect(event.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 font-normal"
                >
                  <option value="0">Choice 1</option>
                  <option value="1">Choice 2</option>
                  <option value="2">Choice 3</option>
                </select>
              </label>
            </section>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setComposerOpen(false)}
                disabled={uploading}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={!selectedFile || uploading}>
                {uploading ? "Sharing…" : "Share story"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <StoryViewer
        stories={stories}
        index={selectedIndex ?? 0}
        viewerId={userId}
        onChange={setSelectedIndex}
        onClose={() => setSelectedIndex(null)}
      />
    </section>
  );
}
