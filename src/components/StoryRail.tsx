import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Camera,
  Play,
  Send,
  MessageSquare,
  MoreVertical,
  X,
  Plus,
  Share2,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { profileFromRow, useMediaUrl, type Profile } from "@/lib/atfun";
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
const REACTIONS = ["❤️", "😂", "😮", "😢", "👍", "🔥"];
const SAMPLE_PROFILE_STORIES = [
  {
    id: "day-out",
    label: "Day out",
    title: "A little sunshine ☀️",
    detail: "Moments worth keeping.",
    emoji: "🌅",
    background: "linear-gradient(145deg,#f97316,#ec4899 55%,#7c3aed)",
  },
  {
    id: "good-food",
    label: "Good food",
    title: "Good food, good mood 🍓",
    detail: "Sharing the little joys.",
    emoji: "🍓",
    background: "linear-gradient(145deg,#16a34a,#0d9488 52%,#0e7490)",
  },
  {
    id: "behind-scenes",
    label: "Behind scenes",
    title: "Behind the scenes 🎬",
    detail: "A peek at what I’m creating.",
    emoji: "🎬",
    background: "linear-gradient(145deg,#2563eb,#4f46e5 50%,#9333ea)",
  },
  {
    id: "memories",
    label: "Memories",
    title: "Making memories 💙",
    detail: "The best moments are shared.",
    emoji: "💙",
    background: "linear-gradient(145deg,#0891b2,#2563eb 55%,#1e3a8a)",
  },
];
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
      className="flex w-[88px] shrink-0 flex-col items-center gap-1.5 text-center"
      aria-label={`View ${count} stories by ${label}`}
    >
      <span className="relative block h-[124px] w-[88px] overflow-hidden rounded-xl border border-foreground/15 bg-muted shadow-sm">
        <span className="absolute inset-0 block h-full w-full bg-background">
          {media ? (
            story.media_type === "video" ? (
              <span className="relative block h-full w-full overflow-hidden rounded-xl bg-black">
                <video
                  src={media}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full rounded-xl object-cover"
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
                className="h-full w-full rounded-xl object-cover"
              />
            )
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white">
              <Camera className="h-6 w-6" />
            </span>
          )}
        </span>
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-1.5 pb-2 pt-7 text-left text-[11px] font-extrabold leading-tight text-white">
          {label}
        </span>
      </span>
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
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("atfun-story-overlay", { detail: { active: !!story } }));
    return () => {
      window.dispatchEvent(new CustomEvent("atfun-story-overlay", { detail: { active: false } }));
    };
  }, [story?.id]);
  const { data: media } = useMediaUrl(story?.media_path);
  const [stickerAnswer, setStickerAnswer] = useState("");
  const [stickerBusy, setStickerBusy] = useState(false);
  const [replyPanelOpen, setReplyPanelOpen] = useState(false);
  const [storyMenuOpen, setStoryMenuOpen] = useState(false);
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
  const { data: storyReplies = [], isLoading: repliesLoading } = useQuery<
    Array<{ id: string; body: string; created_at: string }>
  >({
    queryKey: ["story-replies", story?.id],
    enabled: !!story?.id && replyPanelOpen,
    queryFn: async () => {
      const { data, error } = await pendingStorySchemaClient
        .from("story_replies")
        .select("id,body,created_at")
        .eq("story_id", story!.id)
        .order("created_at", { ascending: true });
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
    setReplyPanelOpen(false);
    setStoryMenuOpen(false);
    setInteractionActive(false);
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
      await qc.invalidateQueries({ queryKey: ["story-replies", story.id] });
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

  async function shareStory() {
    if (!story) return;
    const profileUrl = window.location.href.split("#")[0] ?? window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: story.profiles?.display_name || "ATFUN story",
          text: "View this profile on ATFUN",
          url: profileUrl,
        });
      } else {
        await navigator.clipboard.writeText(profileUrl);
        toast.success("Profile link copied");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Could not share this story.");
    }
    setStoryMenuOpen(false);
    setInteractionActive(false);
  }

  async function saveStoryToDevice() {
    if (!story || story.user_id !== viewerId || !media) return;
    try {
      const response = await fetch(media);
      if (!response.ok) throw new Error("Media download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `atfun-story-${story.id}.${story.media_type === "video" ? "mp4" : "jpg"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      toast.success("Story saved to your device");
    } catch {
      toast.error("Could not save this story. Please try again.");
    }
    setStoryMenuOpen(false);
    setInteractionActive(false);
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
      <DialogContent
        showCloseButton={false}
        className="h-[100dvh] w-screen max-w-none overflow-hidden rounded-none border-0 bg-black p-0 text-white sm:rounded-none"
      >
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
                                animationPlayState:
                                  photoPaused || interactionActive ? "paused" : "running",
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
              <div className="absolute left-0 right-0 top-10 z-20 flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 pb-5 pt-2">
                {story.profiles && <UserAvatar profile={story.profiles} size={48} />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-extrabold leading-tight">
                    {story.profiles?.display_name || story.profiles?.username || "ATFUN member"}
                  </p>
                  <p className="text-sm font-medium text-white/70">
                    {(() => {
                      const elapsed = Math.max(
                        0,
                        Date.now() - new Date(story.created_at).getTime(),
                      );
                      const minutes = Math.floor(elapsed / 60000);
                      if (minutes < 60) return minutes <= 1 ? "Just now" : minutes + "m ago";
                      const hours = Math.floor(minutes / 60);
                      if (hours < 24) return hours + "h ago";
                      return Math.floor(hours / 24) + "d ago";
                    })()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setReplyPanelOpen((open) => {
                      setInteractionActive(!open);
                      return !open;
                    })
                  }
                  aria-label="View story replies"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-white hover:bg-white/15"
                >
                  <MessageSquare className="h-8 w-8 stroke-[2.8]" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setStoryMenuOpen((open) => {
                      setInteractionActive(!open);
                      return !open;
                    })
                  }
                  aria-label="Story options"
                  className="grid h-11 w-8 shrink-0 place-items-center rounded-lg text-white hover:bg-white/15"
                >
                  <MoreVertical className="h-7 w-7 stroke-[3]" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close story"
                  className="grid h-11 w-10 shrink-0 place-items-center rounded-lg text-white hover:bg-white/15"
                >
                  <X className="h-9 w-9 stroke-[3]" />
                </button>
              </div>
            )}
            {!mediaFull && storyMenuOpen && (
              <div className="absolute right-14 top-24 z-30 min-w-48 rounded-xl border border-white/20 bg-black/90 p-2 shadow-xl">
                {story.media_type === "video" ? (
                  <button
                    type="button"
                    onClick={() => {
                      const video = videoRef.current;
                      if (video) {
                        if (video.paused) {
                          void video.play();
                          setVideoPaused(false);
                        } else {
                          video.pause();
                          setVideoPaused(true);
                        }
                      }
                      setStoryMenuOpen(false);
                      setInteractionActive(false);
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                  >
                    {videoPaused ? "Resume video" : "Pause video"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoPaused((paused) => !paused);
                      setStoryMenuOpen(false);
                      setInteractionActive(false);
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                  >
                    {photoPaused ? "Resume story" : "Pause story"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void shareStory()}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                >
                  <Share2 className="h-4 w-4" /> Share story
                </button>
                {story.user_id === viewerId && (
                  <>
                    <button
                      type="button"
                      onClick={() => void saveStoryToDevice()}
                      disabled={!media}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15 disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" /> Save to device
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoryMenuOpen(false);
                        void addSticker("poll");
                      }}
                      disabled={stickerBusy}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                    >
                      Add poll
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoryMenuOpen(false);
                        void addSticker("quiz");
                      }}
                      disabled={stickerBusy}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                    >
                      Add quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoryMenuOpen(false);
                        void addSticker("question");
                      }}
                      disabled={stickerBusy}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                    >
                      Add question
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoryMenuOpen(false);
                        void saveHighlight();
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-white hover:bg-white/15"
                    >
                      Add to highlights
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStoryMenuOpen(false);
                        void deleteStory();
                      }}
                      disabled={deleting}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-bold text-red-300 hover:bg-white/15"
                    >
                      Delete story
                    </button>
                  </>
                )}
              </div>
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
                  className={`atfun-camera-media ${
                    mediaFull
                      ? "h-[100dvh] w-screen max-h-[100dvh] max-w-screen object-contain"
                      : "absolute inset-0 h-full w-full object-cover"
                  }`}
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
                  className={`atfun-camera-media ${
                    mediaFull
                      ? "h-[100dvh] w-screen max-h-[100dvh] max-w-screen object-contain"
                      : "absolute inset-0 h-full w-full object-cover"
                  }`}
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
            {!mediaFull && replyPanelOpen && (
              <section
                className="absolute left-3 right-3 bottom-28 z-20 max-h-[42dvh] overflow-y-auto rounded-2xl border border-white/20 bg-black/90 p-3 text-white shadow-2xl"
                aria-label="Story replies"
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-extrabold">STORY REPLIES</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyPanelOpen(false);
                      setInteractionActive(false);
                    }}
                    aria-label="Close story replies"
                    className="text-2xl font-black"
                  >
                    ×
                  </button>
                </div>
                {repliesLoading ? (
                  <p className="text-sm text-white/70">Loading replies…</p>
                ) : storyReplies.length === 0 ? (
                  <p className="text-sm text-white/70">No replies yet.</p>
                ) : (
                  storyReplies.map((reply) => (
                    <div key={reply.id} className="border-b border-white/15 py-2 last:border-0">
                      <p className="text-sm">{reply.body}</p>
                      <p className="mt-1 text-[10px] text-white/50">
                        {new Date(reply.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </section>
            )}
            {!mediaFull && story.caption && (
              <p className="absolute bottom-44 z-[3] max-w-[90%] text-center text-base font-extrabold drop-shadow">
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
                  <div className="grid grid-cols-6 gap-2">
                    {REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        disabled={reacting}
                        onClick={() => void react(emoji)}
                        aria-label={`React ${emoji}`}
                        aria-pressed={myReaction === emoji}
                        className={`grid aspect-square min-w-0 w-full place-items-center rounded-full border border-white/20 text-[clamp(22px,7vw,34px)] shadow-lg ${myReaction === emoji ? "bg-white/35 ring-2 ring-white" : "bg-white/10 backdrop-blur-sm"}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <form
                    onSubmit={sendReply}
                    className="flex items-center gap-2 rounded-full border border-white/30 bg-black/80 p-2"
                  >
                    <MessageSquare
                      aria-hidden="true"
                      className="ml-2 h-7 w-7 shrink-0 text-white/90"
                    />
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value.slice(0, 500))}
                      onFocus={() => setInteractionActive(true)}
                      onBlur={() => setInteractionActive(false)}
                      maxLength={500}
                      placeholder="Reply to story…"
                      aria-label="Reply to story"
                      className="min-w-0 flex-1 bg-transparent px-2 py-3 text-base font-medium text-white outline-none placeholder:text-white/65"
                    />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      disabled={!replyText.trim() || sendingReply}
                      aria-label="Send story reply"
                      className="h-14 w-14 shrink-0 rounded-full bg-white/20 text-white hover:bg-white/30"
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

export function StoryRail({ userId, profileId }: { userId: string; profileId: string }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedSample, setSelectedSample] = useState<
    (typeof SAMPLE_PROFILE_STORIES)[number] | null
  >(null);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("atfun-story-overlay", { detail: { active: composerOpen } }),
    );
    return () => {
      window.dispatchEvent(new CustomEvent("atfun-story-overlay", { detail: { active: false } }));
    };
  }, [composerOpen]);

  const [composerMode, setComposerMode] = useState<
    "menu" | "photo" | "video" | "text" | "poll" | "question"
  >("menu");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsInput, setPollOptionsInput] = useState(["", ""]);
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
    queryKey: ["stories", profileId],
    queryFn: async () => {
      // Fetch stories and profiles separately so a missing/stale PostgREST
      // relationship cache cannot break the entire Stories rail.
      const { data: rows, error: storyError } = await pendingStorySchemaClient
        .from("stories")
        .select("id, user_id, media_path, media_type, caption, created_at, expires_at")
        .eq("user_id", profileId)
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
        profilesById = new Map(
          (profiles ?? []).map((profile) => [profile.id, profileFromRow(profile)]),
        );
      }
      return storyRows.map((story) => ({
        ...story,
        profiles: profilesById.get(story.user_id) ?? null,
        seen: viewedIds.has(story.id),
      }));
    },
    refetchInterval: 60_000,
  });
  const owners = Array.from(new Map(stories.map((s) => [s.user_id, s])).values());
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  function removeSelectedFile() {
    setSelectedFile(null);
    if (input.current) input.current.value = "";
    if (videoInput.current) videoInput.current.value = "";
  }

  async function addStory(file: File) {
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast.error("Choose an image or video.");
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
      const pollOptions = pollOptionsInput.map((option) => option.trim()).filter(Boolean);
      const quizOptions = [
        quizOptionOne.trim(),
        quizOptionTwo.trim(),
        quizOptionThree.trim(),
      ].filter(Boolean);
      if (pollQuestion.trim() && pollOptions.length < 2)
        throw new Error("Add at least two poll options or clear the poll question.");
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
      setPollOptionsInput(["", ""]);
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
      <div className="flex items-start gap-2 overflow-x-auto bg-background px-3 pb-[14px] pt-[10px] text-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {profileId === userId && (
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            disabled={uploading}
            className="flex w-[88px] shrink-0 flex-col items-center gap-1.5 text-center"
            aria-label="Create story"
          >
            <span className="flex h-[124px] w-[88px] shrink-0 items-center justify-center rounded-xl border border-[#0b63ce] bg-[#1877f2] text-white shadow-sm">
              <Plus aria-hidden="true" className="block h-12 w-12 shrink-0 stroke-[4.5]" />
            </span>
            <span className="w-full truncate text-[11px] font-extrabold leading-[15px]">
              {uploading ? "Uploading…" : "Create story"}
            </span>
          </button>
        )}
        {profileId === userId &&
          SAMPLE_PROFILE_STORIES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => setSelectedSample(sample)}
              aria-label={`Preview sample story: ${sample.label}`}
              className="relative flex h-[124px] w-[88px] shrink-0 items-end overflow-hidden rounded-xl border border-foreground/15 text-left shadow-sm"
              style={{ background: sample.background }}
            >
              <span className="absolute inset-0 flex items-center justify-center text-4xl">
                {sample.emoji}
              </span>
              <span className="relative w-full bg-gradient-to-t from-black/85 to-transparent px-1.5 pb-2 pt-7 text-[11px] font-extrabold text-white">
                {sample.label}
              </span>
            </button>
          ))}
        {profileId === userId && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Choose story photo"
              disabled={uploading}
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                if (e.target.files?.[0]) setComposerMode("photo");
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
                if (e.target.files?.[0]) setComposerMode("video");
                e.target.value = "";
              }}
            />
          </>
        )}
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
      <Dialog open={!!selectedSample} onOpenChange={(open) => !open && setSelectedSample(null)}>
        <DialogContent className="max-w-sm overflow-hidden border-0 bg-black p-0 text-white">
          <DialogTitle className="sr-only">
            {selectedSample?.title ?? "Sample story preview"}
          </DialogTitle>
          {selectedSample && (
            <div
              className="relative flex min-h-[65dvh] flex-col justify-between overflow-hidden p-5"
              style={{ background: selectedSample.background }}
            >
              <div className="flex gap-1.5">
                <span className="h-1 flex-1 rounded-full bg-white" />
                <span className="h-1 flex-1 rounded-full bg-white/40" />
                <span className="h-1 flex-1 rounded-full bg-white/40" />
              </div>
              <div className="space-y-4 text-center">
                <div className="text-7xl">{selectedSample.emoji}</div>
                <h4 className="text-2xl font-black">{selectedSample.title}</h4>
                <p className="text-sm font-semibold text-white/90">{selectedSample.detail}</p>
              </div>
              <div className="text-center text-[10px] font-extrabold tracking-[0.2em] text-white/80">
                SAMPLE STORY · PREVIEW ONLY
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={composerOpen}
        onOpenChange={(open) => {
          setComposerOpen(open);
          if (!open) {
            setComposerMode("menu");
            setSelectedFile(null);
            setCaption("");
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="!inset-0 !left-0 !top-0 !h-[100dvh] !max-h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 overflow-y-auto rounded-none border-0 bg-blue-700 p-4 text-white shadow-none"
        >
          <header className="relative mb-6 flex min-h-12 items-center justify-center border-b border-white/30 pb-3">
            {composerMode !== "menu" && (
              <button
                type="button"
                onClick={() => setComposerMode("menu")}
                aria-label="Back to story options"
                className="absolute left-0 grid h-12 w-12 place-items-center rounded-full text-white hover:bg-white/15"
              >
                <ArrowLeft aria-hidden="true" className="h-8 w-8 stroke-[4.5]" />
              </button>
            )}
            <DialogTitle className="whitespace-nowrap text-center text-lg font-black leading-none tracking-normal text-white">
              CREATE STORIES
            </DialogTitle>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Exit create stories"
              className="absolute right-0 grid h-11 w-11 place-items-center rounded-full text-white hover:bg-white/15"
            >
              <X className="h-8 w-8 stroke-[3.5]" />
            </button>
          </header>
          {composerMode === "menu" ? (
            <div className="mx-auto flex w-full max-w-md flex-col gap-4 pt-4">
              <Button
                type="button"
                onClick={() => input.current?.click()}
                className="h-14 w-full rounded-xl border-2 border-white bg-white text-lg font-extrabold text-blue-700 hover:bg-blue-50"
              >
                ADD PHOTO
              </Button>
              <Button
                type="button"
                onClick={() => videoInput.current?.click()}
                className="h-14 w-full rounded-xl border-2 border-white bg-white text-lg font-extrabold text-blue-700 hover:bg-blue-50"
              >
                ADD VIDEO
              </Button>
              <Button
                type="button"
                onClick={() => setComposerMode("text")}
                className="h-14 w-full rounded-xl border-2 border-white bg-white text-lg font-extrabold text-blue-700 hover:bg-blue-50"
              >
                ADD TEXT
              </Button>
              <Button
                type="button"
                onClick={() => setComposerMode("poll")}
                className="h-14 w-full rounded-xl border-2 border-white bg-white text-lg font-extrabold text-blue-700 hover:bg-blue-50"
              >
                ADD POLL
              </Button>
              <Button
                type="button"
                onClick={() => setComposerMode("question")}
                className="h-14 w-full rounded-xl border-2 border-white bg-white text-lg font-extrabold text-blue-700 hover:bg-blue-50"
              >
                ADD QUESTION
              </Button>
            </div>
          ) : (
            <form
              className="mx-auto w-full max-w-xl space-y-4 pb-6"
              onSubmit={(event) => {
                event.preventDefault();
                if (composerMode === "text") {
                  const value = caption.trim();
                  if (!value) {
                    toast.error("Write something for your text story.");
                    return;
                  }
                  const canvas = document.createElement("canvas");
                  canvas.width = 1080;
                  canvas.height = 1920;
                  const ctx = canvas.getContext("2d");
                  if (!ctx) {
                    toast.error("Could not prepare your text story.");
                    return;
                  }
                  ctx.fillStyle = "#0756d8";
                  ctx.fillRect(0, 0, 1080, 1920);
                  ctx.fillStyle = "#fff";
                  ctx.textAlign = "center";
                  ctx.textBaseline = "middle";
                  ctx.font = "bold 64px sans-serif";
                  const words = value.split(/\s+/);
                  const lines: string[] = [];
                  let line = "";
                  for (const word of words) {
                    const next = line ? line + " " + word : word;
                    if (ctx.measureText(next).width > 900 && line) {
                      lines.push(line);
                      line = word;
                    } else line = next;
                  }
                  if (line) lines.push(line);
                  const step = 86;
                  const y = (1920 - lines.length * step) / 2;
                  lines.forEach((item, index) => ctx.fillText(item, 540, y + index * step, 900));
                  canvas.toBlob((blob) => {
                    if (!blob) {
                      toast.error("Could not create your text story.");
                      return;
                    }
                    void addStory(new File([blob], "atfun-text-story.png", { type: "image/png" }));
                  }, "image/png");
                  return;
                }
                if (!selectedFile) {
                  toast.error("Add a photo or video for this story.");
                  return;
                }
                void addStory(selectedFile);
              }}
            >
              {previewUrl && selectedFile && (
                <div className="relative mx-auto w-full">
                  {selectedFile.type.startsWith("video/") ? (
                    <video
                      src={previewUrl}
                      controls
                      muted
                      playsInline
                      className="max-h-[45dvh] w-full rounded-xl object-contain"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Story preview"
                      className="max-h-[45dvh] w-full rounded-xl object-contain"
                    />
                  )}
                  <button
                    type="button"
                    onClick={removeSelectedFile}
                    disabled={uploading}
                    aria-label="Remove selected story media"
                    title="Remove selected media"
                    className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full border-2 border-white bg-black/80 text-white shadow-lg disabled:opacity-50"
                  >
                    <X className="h-7 w-7 stroke-[3.5]" />
                  </button>
                  <p className="mt-2 text-center text-sm font-bold text-white">
                    {selectedFile.name}
                  </p>
                </div>
              )}
              {(composerMode === "photo" ||
                composerMode === "video" ||
                composerMode === "poll" ||
                composerMode === "question") && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => input.current?.click()}
                    className="flex-1 bg-white font-bold text-blue-700 hover:bg-blue-50"
                  >
                    ADD PHOTO
                  </Button>
                  <Button
                    type="button"
                    onClick={() => videoInput.current?.click()}
                    className="flex-1 bg-white font-bold text-blue-700 hover:bg-blue-50"
                  >
                    ADD VIDEO
                  </Button>
                </div>
              )}
              {composerMode === "text" && (
                <label className="block space-y-2 font-bold">
                  WRITE YOUR STORY
                  <textarea
                    value={caption}
                    onChange={(event) => setCaption(event.target.value.slice(0, 500))}
                    maxLength={500}
                    rows={6}
                    placeholder="What would you like to share?"
                    className="w-full rounded-xl border-2 border-white/70 bg-white p-4 text-lg font-semibold text-black"
                  />
                </label>
              )}
              {(composerMode === "photo" || composerMode === "video") && (
                <label className="block space-y-2 font-bold">
                  STORY CAPTION (OPTIONAL)
                  <textarea
                    value={caption}
                    onChange={(event) => setCaption(event.target.value.slice(0, 220))}
                    maxLength={220}
                    rows={2}
                    placeholder="Add a thought to your story…"
                    className="w-full rounded-xl border-2 border-white/70 bg-white p-3 font-normal text-black"
                  />
                </label>
              )}
              {composerMode === "poll" && (
                <section className="space-y-3 rounded-xl border-2 border-white/60 bg-blue-800 p-4">
                  <h3 className="font-black">CREATE A POLL</h3>
                  <input
                    value={pollQuestion}
                    onChange={(event) => setPollQuestion(event.target.value.slice(0, 100))}
                    maxLength={100}
                    placeholder="Ask your followers…"
                    className="w-full rounded-lg border-2 border-white/70 bg-white px-3 py-3 font-semibold text-black"
                  />
                  <div className="space-y-2">
                    {pollOptionsInput.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          value={option}
                          onChange={(event) =>
                            setPollOptionsInput((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? event.target.value.slice(0, 40) : item,
                              ),
                            )
                          }
                          maxLength={40}
                          placeholder={`Answer ${index + 1}`}
                          aria-label={`Poll answer option ${index + 1}`}
                          className="min-w-0 flex-1 rounded-lg border-2 border-white/70 bg-white px-3 py-3 text-black"
                        />
                        {pollOptionsInput.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPollOptionsInput((current) =>
                                current.filter((_, itemIndex) => itemIndex !== index),
                              )
                            }
                            aria-label={`Remove answer option ${index + 1}`}
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-white text-xl font-black text-white"
                          >
                            −
                          </button>
                        )}
                      </div>
                    ))}
                    <Button
                      type="button"
                      onClick={() => setPollOptionsInput((current) => [...current, ""])}
                      className="h-11 w-full border-2 border-white bg-transparent font-extrabold text-white hover:bg-white/10"
                    >
                      + ADD ANOTHER OPTION
                    </Button>
                  </div>
                </section>
              )}
              {composerMode === "question" && (
                <section className="space-y-3 rounded-xl border-2 border-white/60 bg-blue-800 p-4">
                  <h3 className="font-black">ADD A QUESTION WITH CHOICES</h3>
                  <input
                    value={quizQuestion}
                    onChange={(event) => setQuizQuestion(event.target.value.slice(0, 120))}
                    maxLength={120}
                    placeholder="Write your question…"
                    className="w-full rounded-lg border-2 border-white/70 bg-white px-3 py-3 font-semibold text-black"
                  />
                  <input
                    value={quizOptionOne}
                    onChange={(event) => setQuizOptionOne(event.target.value.slice(0, 60))}
                    maxLength={60}
                    placeholder="Answer choice 1"
                    className="w-full rounded-lg border-2 border-white/70 bg-white px-3 py-3 text-black"
                  />
                  <input
                    value={quizOptionTwo}
                    onChange={(event) => setQuizOptionTwo(event.target.value.slice(0, 60))}
                    maxLength={60}
                    placeholder="Answer choice 2"
                    className="w-full rounded-lg border-2 border-white/70 bg-white px-3 py-3 text-black"
                  />
                  <input
                    value={quizOptionThree}
                    onChange={(event) => setQuizOptionThree(event.target.value.slice(0, 60))}
                    maxLength={60}
                    placeholder="Answer choice 3 (optional)"
                    className="w-full rounded-lg border-2 border-white/70 bg-white px-3 py-3 text-black"
                  />
                  <label className="block space-y-1 font-bold">
                    CORRECT ANSWER
                    <select
                      value={quizCorrect}
                      onChange={(event) => setQuizCorrect(event.target.value)}
                      className="w-full rounded-lg border-2 border-white/70 bg-white px-3 py-3 font-semibold text-black"
                    >
                      <option value="0">Answer choice 1</option>
                      <option value="1">Answer choice 2</option>
                      <option value="2">Answer choice 3</option>
                    </select>
                  </label>
                  <p className="text-xs font-semibold text-white/90">
                    Viewers can tap one of the choices to answer.
                  </p>
                </section>
              )}
              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={() => setComposerMode("menu")}
                  disabled={uploading}
                  className="h-12 flex-1 border-2 border-white bg-transparent font-bold text-white hover:bg-white/10"
                >
                  BACK
                </Button>
                <Button
                  type="submit"
                  disabled={uploading || (composerMode !== "text" && !selectedFile)}
                  className="h-12 flex-1 bg-white font-extrabold text-blue-700 hover:bg-blue-50"
                >
                  {uploading
                    ? "SHARING…"
                    : composerMode === "text"
                      ? "SHARE TEXT STORY"
                      : "SHARE STORY"}
                </Button>
              </div>
            </form>
          )}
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
