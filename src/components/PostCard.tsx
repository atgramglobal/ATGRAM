import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Flag,
  Heart,
  MessageCircle,
  Pin,
  Trash2,
  Share2,
  Repeat2,
  Undo2,
  MapPin,
  Bookmark,
  Pencil,
  EyeOff,
  Eye,
  MoreVertical,
  Link2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Sparkles,
  Plus,
  Sticker,
  Mic,
  Square,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  REPORT_CATEGORIES,
  profilesFromRows,
  timeAgo,
  useMediaUrl,
  type Profile,
} from "@/lib/atfun";
import { getReelEffect } from "@/lib/reel-effects";

import { VerifiedBadge } from "./VerifiedBadge";
import { UserAvatar } from "./UserAvatar";
import { ReportDialog } from "./ReportDialog";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { TextPost } from "./TextPost";

export type PostRow = {
  id: string;
  user_id: string;
  image_url: string;
  post_type?: "media" | "text";
  reel_effect?: string | null;
  reel_speed?: number | null;
  bg_gradient?: string | null;
  location?: string | null;
  caption: string | null;
  alt_text?: string | null;
  audience?: "everyone" | "followers" | "close_friends" | "only_me";
  allow_comments?: boolean;
  allow_remix?: boolean;
  allow_sharing?: boolean;
  view_once?: boolean;
  pinned_comment_id?: string | null;
  created_at: string;
  profiles: Profile | null;
  sub_profiles?: { username: string; display_name: string | null } | null;
  likes: { user_id: string }[];
  comments: { count: number }[];
  post_media?: { media_path: string; position: number }[];
};

// Keep the core post query independent of optional multi-photo schema.
// Post media is fetched separately in PostCard so an unapplied migration
// cannot make Home, Explore, Reels, Saved, Hidden, or profile feeds fail.
export const POST_SELECT =
  "*, profiles!posts_user_id_fkey(*), sub_profiles(username, display_name), likes(user_id), comments(count)";

type PendingPostRelation =
  "post_music" | "post_media" | "post_reposts" | "saved_posts" | "hidden_posts" | "comment_reports";
type PostMediaReference = { media_path: string; position: number };

function fromPendingPostRelation(table: PendingPostRelation) {
  return (supabase as any).from(table);
}

export function PostCard({
  post,
  meId,
  immersive = false,
}: {
  post: PostRow;
  meId: string;
  immersive?: boolean;
}) {
  const qc = useQueryClient();
  const [dataSaverEnabled, setDataSaverEnabled] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("atfun_settings_v1_" + meId) || "{}").dataSaver === true
      );
    } catch {
      return false;
    }
  });
  const [dataSaverMediaLoaded, setDataSaverMediaLoaded] = useState(false);
  useEffect(() => {
    const readPreference = () => {
      try {
        setDataSaverEnabled(
          JSON.parse(localStorage.getItem("atfun_settings_v1_" + meId) || "{}").dataSaver === true,
        );
      } catch {
        setDataSaverEnabled(false);
      }
    };
    window.addEventListener("atfun-settings-update", readPreference);
    return () => window.removeEventListener("atfun-settings-update", readPreference);
  }, [meId]);
  useEffect(() => setDataSaverMediaLoaded(false), [post.id]);
  const [viewOnceUrl, setViewOnceUrl] = useState<string | null>(null);
  const [viewOnceOpened, setViewOnceOpened] = useState(false);
  const { data: viewOnceReceipt, refetch: refetchViewOnceReceipt } = useQuery({
    queryKey: ["view-once-receipt", post.id, meId],
    enabled: !!post.view_once && meId !== post.user_id,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("post_view_once_views")
        .select("id")
        .eq("post_id", post.id)
        .eq("viewer_id", meId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const { data: img } = useMediaUrl(
    post.view_once && meId !== post.user_id ? null : post.image_url,
  );
  async function openViewOnce() {
    if (!post.view_once || viewOnceOpened || viewOnceReceipt || viewOnceUrl) return;
    const { error } = await (supabase as any)
      .from("post_view_once_views")
      .insert({ post_id: post.id, viewer_id: meId });
    if (error) {
      if (error.code === "23505") {
        setViewOnceOpened(true);
        await refetchViewOnceReceipt();
        return;
      }
      toast.error(error.message || "This View Once post could not be opened.");
      return;
    }
    const { data, error: urlError } = await supabase.storage
      .from("media")
      .createSignedUrl(post.image_url, 60);
    if (urlError || !data?.signedUrl) {
      toast.error("The media could not be opened.");
      return;
    }
    setViewOnceUrl(data.signedUrl);
    setViewOnceOpened(true);
    await refetchViewOnceReceipt();
  }
  const [mediaIndex, setMediaIndex] = useState(0);
  const { data: musicCredit } = useQuery({
    queryKey: ["post-music", post.id],
    enabled: !!post.id,
    queryFn: async () => {
      const { data, error } = await fromPendingPostRelation("post_music")
        .select("track_title, artist_name")
        .eq("post_id", post.id)
        .maybeSingle();
      if (error?.code === "42P01" || error?.code === "PGRST205") return null;
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const { data: attachedSound } = useQuery({
    queryKey: ["post-attached-sound", post.id],
    enabled: !!post.id,
    queryFn: async () => {
      const db = supabase as any;
      const { data: link, error: linkError } = await db
        .from("post_sounds")
        .select("sound_id")
        .eq("post_id", post.id)
        .maybeSingle();
      if (linkError) {
        if (linkError.code === "42P01" || linkError.code === "PGRST205") return null;
        throw linkError;
      }
      if (!link?.sound_id) return null;
      const { data: sound, error: soundError } = await db
        .from("sounds")
        .select("id, title, is_original, user_id, status, sound_type, audio_path")
        .eq("id", link.sound_id)
        .eq("status", "approved")
        .maybeSingle();
      if (soundError) {
        if (soundError.code === "42P01" || soundError.code === "PGRST205") return null;
        throw soundError;
      }
      return sound;
    },
    retry: false,
  });
  const { data: soundUploader } = useQuery({
    queryKey: ["sound-uploader", attachedSound?.user_id],
    enabled: !!attachedSound?.user_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", attachedSound!.user_id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const { data: attachedSoundUrl } = useQuery({
    queryKey: ["post-sound-url", attachedSound?.id],
    enabled: !!attachedSound?.audio_path,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("media")
        .createSignedUrl(attachedSound!.audio_path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
    retry: false,
  });
  const soundAttribution = attachedSound
    ? attachedSound.is_original
      ? attachedSound.user_id === post.user_id
        ? `ORIGINAL SOUND · @${post.profiles?.username ?? "creator"}`
        : `Original sound · @${soundUploader?.username ?? "creator"}`
      : attachedSound.title
    : musicCredit
      ? `${musicCredit.track_title} · ${musicCredit.artist_name}`
      : null;
  const { data: postMedia = [] } = useQuery<PostMediaReference[]>({
    queryKey: ["post-media", post.id],
    enabled: !!post.id,
    queryFn: async () => {
      const { data, error } = await fromPendingPostRelation("post_media")
        .select("media_path, position")
        .eq("post_id", post.id)
        .order("position", { ascending: true });
      // Migration 0033 may not yet be applied to the connected Supabase
      // project. In that case show the primary post media, not a broken feed.
      if (error?.code === "42P01" || error?.code === "PGRST200" || error?.code === "PGRST205") {
        return [];
      }
      if (error) throw error;
      return data ?? [];
    },
    retry: false,
  });
  const { data: galleryUrls = [] } = useQuery({
    queryKey: ["post-media-urls", post.id, postMedia.map((item) => item.media_path).join("|")],
    enabled: postMedia.length > 0,
    queryFn: async () => {
      const paths = [...postMedia]
        .sort((a, b) => a.position - b.position)
        .map((item) => item.media_path);
      const { data, error } = await supabase.storage.from("media").createSignedUrls(paths, 3600);
      if (error) throw error;
      return (data ?? []).map((item) => item.signedUrl).filter((url): url is string => !!url);
    },
  });
  const mediaItems = useMemo(
    () =>
      post.view_once && meId !== post.user_id
        ? viewOnceUrl
          ? [viewOnceUrl]
          : []
        : galleryUrls.length
          ? galleryUrls
          : img
            ? [img]
            : [],
    [galleryUrls, img, post.view_once, meId, post.user_id, viewOnceUrl],
  );
  const activeMedia = mediaItems[Math.min(mediaIndex, Math.max(0, mediaItems.length - 1))] ?? img;
  const mediaTouchStart = useRef<{ x: number; y: number } | null>(null);
  function handleMediaTouchStart(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0];
    if (touch) mediaTouchStart.current = { x: touch.clientX, y: touch.clientY };
  }
  function handleMediaTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = mediaTouchStart.current;
    mediaTouchStart.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch || mediaItems.length < 2) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    setMediaIndex((index) => (index + (dx < 0 ? 1 : -1) + mediaItems.length) % mediaItems.length);
  }
  const [showComments, setShowComments] = useState(false);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const { data: captionIsComment = false } = useQuery({
    queryKey: ["post-caption-comment-check", post.id, post.caption],
    enabled: Boolean(post.caption && post.post_type !== "text"),
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("id")
        .eq("post_id", post.id)
        .eq("body", post.caption!)
        .limit(1);
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  });
  const displayCaption = captionIsComment ? null : post.caption;
  const [shareOpen, setShareOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption ?? "");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editMentionTerm, setEditMentionTerm] = useState<string | null>(null);
  const [editMentionMatches, setEditMentionMatches] = useState<
    { id: string; username: string; display_name: string | null }[]
  >([]);
  const [reelMuted, setReelMuted] = useState(true);
  const [reelPaused, setReelPaused] = useState(false);
  const reelVideo = useRef<HTMLVideoElement>(null);
  const reelMediaContainer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!immersive) return;
    const video = reelVideo.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && entry.intersectionRatio >= 0.6 && !reelPaused) {
          void video.play().catch(() => {
            // Playback can be blocked until the viewer interacts with the page.
          });
        } else {
          video.pause();
        }
      },
      { threshold: [0, 0.6, 1] },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [immersive, post.id, reelPaused]);
  const [reelFullScreen, setReelFullScreen] = useState(false);
  const [reelLandscapeFallback, setReelLandscapeFallback] = useState(false);
  const [reelNeedsLandscape, setReelNeedsLandscape] = useState(false);

  async function toggleReelFullScreen() {
    if (reelFullScreen) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          /* CSS fallback remains available. */
        }
      }
      try {
        (screen.orientation as ScreenOrientation & { unlock?: () => void }).unlock?.();
      } catch {
        /* Unsupported browser. */
      }
      setReelFullScreen(false);
      setReelLandscapeFallback(false);
      return;
    }
    setReelFullScreen(true);
    const container = reelMediaContainer.current;
    try {
      if (container?.requestFullscreen) {
        await container.requestFullscreen();
      }
    } catch {
      /* Fall back to the in-app landscape view. */
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (value: string) => Promise<void>;
      };
      if (orientation.lock) await orientation.lock("landscape");
      else setReelLandscapeFallback(true);
    } catch {
      setReelLandscapeFallback(true);
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && reelFullScreen) {
        setReelFullScreen(false);
        setReelLandscapeFallback(false);
        try {
          (screen.orientation as ScreenOrientation & { unlock?: () => void }).unlock?.();
        } catch {
          /* Unsupported browser. */
        }
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [reelFullScreen]);
  const [reelProgress, setReelProgress] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const { data: creatorFollowState, refetch: refetchCreatorFollowState } = useQuery({
    queryKey: ["post-creator-follow-state", meId, post.user_id],
    enabled: !!meId && meId !== post.user_id && !!post.profiles,
    queryFn: async () => {
      const [follow, request] = await Promise.all([
        supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", meId)
          .eq("following_id", post.user_id)
          .maybeSingle(),
        supabase
          .from("follow_requests")
          .select("target_id")
          .eq("requester_id", meId)
          .eq("target_id", post.user_id)
          .maybeSingle(),
      ]);
      if (follow.error) throw follow.error;
      if (request.error) throw request.error;
      return { following: !!follow.data, requested: !!request.data };
    },
    retry: false,
  });
  const followCreator = useMutation({
    mutationFn: async () => {
      if (!post.profiles || meId === post.user_id) return;
      const { error } = post.profiles.is_private
        ? await supabase.from("follow_requests").insert({
            requester_id: meId,
            target_id: post.user_id,
          })
        : await supabase.from("follows").insert({
            follower_id: meId,
            following_id: post.user_id,
          });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(
        post.profiles?.is_private ? "Follow request sent" : `Following @${post.profiles?.username}`,
      );
      await refetchCreatorFollowState();
      void qc.invalidateQueries({ queryKey: ["posts"] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["suggested"] });
    },
    onError: (error: Error) => toast.error(error.message || "Could not follow this account."),
  });
  const creatorFollowed = creatorFollowState?.following ?? false;
  const creatorFollowRequested = creatorFollowState?.requested ?? false;

  useEffect(() => {
    if (window.location.hash !== `#post-${encodeURIComponent(post.id)}`) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`post-${encodeURIComponent(post.id)}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [post.id]);

  useEffect(() => {
    if (!editOpen || editMentionTerm === null || editMentionTerm.length > 20) {
      setEditMentionMatches([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name")
        .ilike("username", `${editMentionTerm}%`)
        .neq("id", meId)
        .order("username")
        .limit(6);
      if (!active) return;
      setEditMentionMatches(error ? [] : (data ?? []));
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [editOpen, editMentionTerm, meId]);

  function updateEditCaption(value: string) {
    setEditCaption(value.slice(0, 2200));
    const match = value.match(/(?:^|\s)@([a-zA-Z0-9_]{0,20})$/);
    setEditMentionTerm(match?.[1] ?? null);
  }

  function insertEditMention(username: string) {
    setEditCaption((current) =>
      current.replace(
        /(?:^|\s)@[a-zA-Z0-9_]{0,20}$/,
        (token) =>
          `${token.startsWith(" ") ? " " : token.startsWith("\n") ? "\n" : ""}@${username} `,
      ),
    );
    setEditMentionTerm(null);
    setEditMentionMatches([]);
  }

  const { data: repostRow } = useQuery({
    queryKey: ["post-repost", meId, post.id],
    enabled: !!meId,
    queryFn: async () => {
      const { data, error } = await fromPendingPostRelation("post_reposts")
        .select("post_id")
        .eq("user_id", meId)
        .eq("post_id", post.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [repostOverride, setRepostOverride] = useState<boolean | null>(null);
  const isReposted = repostOverride ?? !!repostRow;
  async function toggleRepost() {
    const next = !isReposted;
    if (next && post.allow_remix === false) {
      toast.error("The creator has disabled reposting and remixing for this post.");
      return;
    }
    setRepostOverride(next);
    const result = next
      ? await fromPendingPostRelation("post_reposts").insert({ user_id: meId, post_id: post.id })
      : await fromPendingPostRelation("post_reposts")
          .delete()
          .eq("user_id", meId)
          .eq("post_id", post.id);
    if (result.error) {
      setRepostOverride(null);
      toast.error(result.error.message);
      return;
    }
    setRepostOverride(null);
    await qc.invalidateQueries({ queryKey: ["post-repost", meId, post.id] });
    await qc.invalidateQueries({ queryKey: ["post-reposts", post.id] });
    toast.success(next ? "Post reposted" : "Repost removed");
  }

  const { data: savedRow } = useQuery({
    queryKey: ["saved-post", meId, post.id],
    enabled: !!meId,
    queryFn: async () => {
      const { data, error } = await fromPendingPostRelation("saved_posts")
        .select("post_id")
        .eq("user_id", meId)
        .eq("post_id", post.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const isSaved = savedOverride ?? !!savedRow;
  async function toggleSaved() {
    const next = !isSaved;
    setSavedOverride(next);
    const result = next
      ? await fromPendingPostRelation("saved_posts").insert({ user_id: meId, post_id: post.id })
      : await fromPendingPostRelation("saved_posts")
          .delete()
          .eq("user_id", meId)
          .eq("post_id", post.id);
    if (result.error) {
      setSavedOverride(null);
      toast.error(result.error.message);
      return;
    }
    setSavedOverride(null);
    await qc.invalidateQueries({ queryKey: ["saved-post", meId, post.id] });
    await qc.invalidateQueries({ queryKey: ["saved-posts", meId] });
    toast.success(next ? "Post saved" : "Removed from saved posts");
  }
  const liked = post.likes.some((l) => l.user_id === meId);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const isLiked = optimistic ?? liked;
  const likeCount =
    post.likes.length + (optimistic === null ? 0 : optimistic === liked ? 0 : optimistic ? 1 : -1);
  const commentCount = post.comments[0]?.count ?? 0;
  const { data: viewCount = 0 } = useQuery({
    queryKey: ["post-view-count", post.id, meId],
    enabled: !immersive,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("record_post_view", { p_post_id: post.id });
      if (error) throw error;
      return Number(data ?? 0);
    },
    retry: false,
  });
  const { data: repostCount = 0 } = useQuery({
    queryKey: ["post-repost-count", post.id],
    queryFn: async () => {
      const { count, error } = await fromPendingPostRelation("post_reposts")
        .select("id", { count: "exact", head: true })
        .eq("post_id", post.id);
      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205") return 0;
        throw error;
      }
      return count ?? 0;
    },
    retry: false,
  });
  const compactCount = (value: number) =>
    value >= 1_000_000
      ? `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1).replace(/\\.0$/, "")}M`
      : value >= 1_000
        ? `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace(/\\.0$/, "")}K`
        : String(value);

  const toggleLike = useMutation({
    mutationFn: async (next: boolean) => {
      const q = next
        ? supabase.from("likes").insert({ post_id: post.id, user_id: meId })
        : supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", meId);
      const { error } = await q;
      if (error) throw error;
    },
    onMutate: (next) => setOptimistic(next),
    onError: () => setOptimistic(null),
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: ["posts"] });
      setOptimistic(null);
    },
  });

  async function saveEdit() {
    if (savingEdit) return;
    setSavingEdit(true);
    const { error } = await supabase
      .from("posts")
      .update({ caption: editCaption.trim() || null })
      .eq("id", post.id)
      .eq("user_id", meId);
    setSavingEdit(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setEditOpen(false);
    await qc.invalidateQueries({ queryKey: ["posts"] });
    await qc.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Post updated");
  }

  async function remove() {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["posts"] });
  }

  function onShare() {
    if (post.allow_sharing === false) {
      toast.error("The creator has disabled sharing for this post.");
      return;
    }
    setShareOpen(true);
  }

  async function hidePost() {
    if (post.user_id === meId) return;
    const { error } = await fromPendingPostRelation("hidden_posts").insert({
      user_id: meId,
      post_id: post.id,
    });
    if (error) {
      if (error.code === "23505") {
        toast.success("This post is already hidden");
        return;
      }
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["posts"] });
    toast.success("Post hidden from your feed");
  }

  const mediaSource = post.view_once && meId !== post.user_id ? viewOnceUrl : img;
  const videoPost = !!mediaSource && /\.(mp4|webm|mov)(?:[?#].*)?$/i.test(post.image_url ?? "");
  const reelEffect = getReelEffect(post.reel_effect);
  const deferMedia =
    dataSaverEnabled && !immersive && !dataSaverMediaLoaded && (videoPost || mediaItems.length > 1);

  if (immersive) {
    return (
      <article
        id={`post-${encodeURIComponent(post.id)}`}
        className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-black text-white"
      >
        <div
          ref={reelMediaContainer}
          className={cn(
            "relative min-h-0 flex-1 overflow-hidden bg-black",
            reelFullScreen && "h-[100dvh] w-screen flex-none",
            reelFullScreen && reelLandscapeFallback && "fixed inset-0 z-[100]",
          )}
          onTouchStart={handleMediaTouchStart}
          onTouchEnd={handleMediaTouchEnd}
          onDoubleClick={() => !isLiked && toggleLike.mutate(true)}
        >
          {post.post_type === "text" ? (
            <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-background px-5 py-10">
              <TextPost text={post.caption ?? ""} background={post.bg_gradient} />
            </div>
          ) : videoPost ? (
            <video
              ref={reelVideo}
              src={mediaSource ?? undefined}
              muted={reelMuted}
              playsInline
              autoPlay={false}
              loop
              preload="metadata"
              onClick={() => {
                const video = reelVideo.current;
                if (!video) return;
                if (video.paused) {
                  void video.play();
                  setReelPaused(false);
                } else {
                  video.pause();
                  setReelPaused(true);
                }
              }}
              onLoadedMetadata={(event) => {
                setReelNeedsLandscape(
                  event.currentTarget.videoWidth > event.currentTarget.videoHeight,
                );
                event.currentTarget.playbackRate = post.reel_speed ?? 1;
              }}
              onTimeUpdate={(event) => {
                const duration = event.currentTarget.duration;
                if (duration > 0)
                  setReelProgress((event.currentTarget.currentTime / duration) * 100);
              }}
              onEnded={() => setReelProgress(100)}
              aria-label={post.alt_text || post.caption || "Reel video"}
              className={cn(
                "atfun-camera-media absolute inset-0 h-full w-full bg-black",
                reelFullScreen && reelLandscapeFallback
                  ? "absolute left-1/2 top-1/2 h-[100vw] w-[100dvh] -translate-x-1/2 -translate-y-1/2 rotate-90 object-contain"
                  : "object-contain",
              )}
              style={{ filter: reelEffect.filter }}
            />
          ) : activeMedia ? (
            <img
              src={activeMedia}
              alt={post.alt_text || post.caption || "Reel"}
              onLoad={(event) => {
                setReelProgress(100);
                setReelNeedsLandscape(
                  event.currentTarget.naturalWidth > event.currentTarget.naturalHeight,
                );
              }}
              className={cn(
                "absolute inset-0 h-full w-full bg-black",
                reelFullScreen ? "object-cover" : "object-contain",
              )}
              style={{ filter: reelEffect.filter }}
              loading="eager"
              decoding="async"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/60">
              Loading media…
            </div>
          )}
          {videoPost && (
            <button
              type="button"
              onClick={() => {
                const video = reelVideo.current;
                if (!video) return;
                if (video.paused) {
                  void video.play();
                  setReelPaused(false);
                } else {
                  video.pause();
                  setReelPaused(true);
                }
              }}
              aria-label={reelPaused ? "Play Reel" : "Pause Reel"}
              className="absolute bottom-3 left-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white"
            >
              <span className="sr-only">{reelPaused ? "Play" : "Pause"}</span>
              {reelPaused ? <Play className="h-7 w-7 fill-white" /> : <Pause className="h-7 w-7" />}
            </button>
          )}
          {mediaItems.length > 1 && (
            <div className="absolute bottom-16 right-3 z-10 flex items-center gap-2 rounded-full bg-black/60 px-2 py-1 text-xs font-bold">
              {mediaIndex + 1}/{mediaItems.length}
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setMediaIndex((index) => (index - 1 + mediaItems.length) % mediaItems.length)
                }
                className="px-1"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setMediaIndex((index) => (index + 1) % mediaItems.length)}
                className="px-1"
              >
                ›
              </button>
            </div>
          )}
          {reelEffect.id !== "none" && (
            <Link
              to="/new"
              search={{ effect: reelEffect.id }}
              className="absolute bottom-[154px] left-4 z-20 inline-flex items-center gap-2 rounded-full bg-black/75 px-3 py-2 text-xs font-extrabold text-white shadow-lg backdrop-blur-sm"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Try this effect · {reelEffect.name}
            </Link>
          )}
          {soundAttribution && (
            <div className="absolute bottom-[42px] left-4 z-10 max-w-[76%] rounded-xl bg-black/70 px-3 py-2 text-xs font-bold text-white shadow-lg backdrop-blur-sm">
              <div className="truncate">♫ {soundAttribution}</div>
              {attachedSoundUrl && (
                <audio
                  controls
                  preload="none"
                  src={attachedSoundUrl}
                  className="mt-1 h-8 w-56 max-w-full"
                />
              )}
            </div>
          )}
          {displayCaption && post.post_type !== "text" && (
            <div className="absolute bottom-[150px] left-3 right-3 z-20 rounded-xl bg-black/70 px-3 py-2 text-xs font-semibold leading-relaxed text-white shadow-lg backdrop-blur-sm">
              <p
                className={cn(
                  "whitespace-pre-wrap break-words",
                  !captionExpanded && "line-clamp-2",
                )}
              >
                {displayCaption}
              </p>
              {displayCaption.length > 110 && (
                <button
                  type="button"
                  onClick={() => setCaptionExpanded((expanded) => !expanded)}
                  className="mt-1 text-[11px] font-extrabold uppercase text-sky-300"
                >
                  {captionExpanded ? "SEE LESS" : "SEE MORE"}
                </button>
              )}
            </div>
          )}
          {post.profiles && (
            <>
              <Link
                to="/u/$username"
                params={{ username: post.profiles.username }}
                className="absolute bottom-[108px] left-3 flex max-w-[68%] items-center gap-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
              >
                <UserAvatar profile={post.profiles} size={32} />
                <span className="min-w-0 leading-tight">
                  <span className="flex items-center gap-1 truncate text-xs font-extrabold uppercase">
                    {post.profiles.display_name || post.profiles.username}
                    <VerifiedBadge verified={post.profiles.is_verified} size={13} />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] font-bold text-[#8fc5ff]">
                    @{post.profiles.username}
                  </span>
                </span>
              </Link>
              {meId !== post.user_id && !creatorFollowed && !creatorFollowRequested && (
                <button
                  type="button"
                  aria-label={post.profiles.is_private ? "Send follow request" : "Follow creator"}
                  disabled={followCreator.isPending}
                  onClick={() => followCreator.mutate()}
                  className="absolute bottom-[100px] left-[34px] z-30 grid h-5 w-5 place-items-center rounded-full border-2 border-black bg-red-600 text-white shadow-lg disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[4]" />
                </button>
              )}
            </>
          )}
          {videoPost && (
            <div className="absolute inset-x-[17%] bottom-5 z-20 flex h-8 items-center">
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={reelProgress}
                aria-label="Reel playback position"
                onChange={(event) => {
                  const video = reelVideo.current;
                  if (!video || !Number.isFinite(video.duration)) return;
                  const next = Number(event.target.value);
                  video.currentTime = (next / 100) * video.duration;
                  setReelProgress(next);
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/50 accent-white"
              />
            </div>
          )}
        </div>
        <div className="flex h-12 min-h-12 shrink-0 items-center justify-center border-t-2 border-blue-800 bg-blue-700 px-1 pb-[env(safe-area-inset-bottom)] text-white">
          <div className="grid w-fit grid-flow-col auto-cols-[48px] items-center justify-center gap-0 text-white">
            <button
              type="button"
              onClick={() => toggleLike.mutate(!isLiked)}
              aria-label={isLiked ? "Unlike Reel" : "Like Reel"}
              className="flex min-w-0 flex-col items-center justify-center gap-0.5"
            >
              <Heart
                className={cn("h-5 w-5", isLiked ? "fill-[#ff1744] text-[#ff1744]" : "text-white")}
              />
              <span className="text-[10px] font-extrabold leading-none text-white">
                {likeCount}
              </span>
            </button>
            <div
              className="flex min-w-0 flex-col items-center justify-center gap-0.5"
              aria-label="Views"
            >
              <Eye className="h-[18px] w-[18px]" />
              <span className="text-[10px] font-extrabold leading-none text-white">0</span>
            </div>
            {post.allow_comments !== false && (
              <button
                type="button"
                onClick={() => setShowComments((value) => !value)}
                aria-label="Comments"
                className="flex min-w-0 flex-col items-center justify-center gap-0.5"
              >
                <MessageCircle className="h-[18px] w-[18px]" />
                <span className="text-[10px] font-extrabold leading-none text-white">
                  {commentCount}
                </span>
              </button>
            )}
            {(post.allow_remix !== false || isReposted) && (
              <button
                type="button"
                onClick={() => void toggleRepost()}
                aria-label="Repost"
                className="flex min-w-0 flex-col items-center justify-center gap-0.5"
              >
                <Repeat2 className={cn("h-5 w-5", isReposted && "text-[#20cf79]")} />
                <span className="text-[10px] font-extrabold leading-none text-white">
                  {isReposted ? "Reposted" : "Repost"}
                </span>
              </button>
            )}
            {post.allow_sharing !== false && (
              <button
                type="button"
                onClick={onShare}
                aria-label="Share Reel"
                className="flex min-w-0 flex-col items-center justify-center gap-0.5"
              >
                <Share2 className="h-[18px] w-[18px]" />
                <span className="text-[10px] font-extrabold leading-none text-white">Share</span>
              </button>
            )}
            <div className="relative flex min-w-0 flex-col items-center justify-center gap-0.5">
              <button
                type="button"
                onClick={() => setMoreOpen((value) => !value)}
                aria-label="More Reel options"
                aria-expanded={moreOpen}
              >
                <MoreVertical className="h-[18px] w-[18px]" />
              </button>
              <span className="text-[10px] font-extrabold leading-none text-white">More</span>
              {moreOpen && (
                <div className="absolute bottom-full right-0 z-30 mb-2 min-w-36 rounded-xl border border-white/25 bg-popover text-popover-foreground p-2 text-left shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      void toggleSaved();
                    }}
                    aria-pressed={isSaved}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                  >
                    <Bookmark
                      className={cn("h-4 w-4 shrink-0", isSaved && "fill-amber-400 text-amber-400")}
                    />
                    {isSaved ? "Remove from saved" : "Save post"}
                  </button>
                  {post.user_id === meId ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditCaption(post.caption ?? "");
                          setEditOpen(true);
                          setMoreOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                      >
                        <Pencil className="h-4 w-4 shrink-0" />
                        Edit post
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          void remove();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-destructive hover:bg-muted"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                        Delete post
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          void hidePost();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                      >
                        <EyeOff className="h-4 w-4 shrink-0" />
                        Hide post
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoreOpen(false);
                          setReporting(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-destructive hover:bg-muted"
                      >
                        <Flag className="h-4 w-4 shrink-0" />
                        Report post
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        {showComments && (
          <section
            aria-label="Comments"
            className="absolute inset-x-0 bottom-0 z-40 h-[80dvh] min-h-0 w-full overflow-hidden rounded-t-[20px] border border-neutral-200 bg-white text-neutral-950 shadow-2xl dark:border-neutral-800 dark:bg-black dark:text-white"
          >
            <Comments
              postId={post.id}
              postOwnerId={post.user_id}
              pinnedId={post.pinned_comment_id ?? null}
              meId={meId}
              onClose={() => setShowComments(false)}
            />
          </section>
        )}
        <PostShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          post={post}
          meId={meId}
          mediaUrls={mediaItems}
          isReel={immersive}
          musicLabel={
            musicCredit ? `${musicCredit.track_title} · ${musicCredit.artist_name}` : undefined
          }
        />
        {post.user_id !== meId && (
          <ReportDialog
            open={reporting}
            onOpenChange={setReporting}
            meId={meId}
            target={{ kind: "post", postId: post.id }}
          />
        )}
        {post.user_id === meId && (
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogContent className="max-w-md">
              <DialogTitle>Edit post</DialogTitle>
              <textarea
                value={editCaption}
                onChange={(event) => updateEditCaption(event.target.value)}
                maxLength={2200}
                rows={5}
                aria-label="Edit post caption"
                className="mt-3 w-full rounded-xl border-2 border-ink bg-background p-3"
              />
              {editMentionTerm !== null && editMentionMatches.length > 0 && (
                <div
                  role="listbox"
                  aria-label="Mention suggestions"
                  className="mt-1 max-h-40 overflow-y-auto rounded-xl border border-ink bg-card"
                >
                  {editMentionMatches.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      onClick={() => insertEditMention(person.username)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
                    >
                      <span className="font-bold">@{person.username}</span>
                      {person.display_name && (
                        <span className="truncate text-muted-foreground">
                          {person.display_name}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-3 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" disabled={savingEdit} onClick={() => void saveEdit()}>
                  {savingEdit ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </article>
    );
  }

  return (
    <article
      id={`post-${encodeURIComponent(post.id)}`}
      className={cn(
        "-mx-0 overflow-hidden border-0 bg-background text-foreground md:mx-0 md:rounded-none md:border-0",
        immersive &&
          "!mx-0 !flex !h-full !min-h-0 !w-full !flex-col !rounded-none !border-0 !shadow-none",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3 bg-background p-3 font-bold text-foreground",
          immersive && "shrink-0 py-2",
        )}
      >
        {post.profiles && (
          <Link
            to="/u/$username"
            params={{ username: post.profiles.username }}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <UserAvatar profile={post.profiles} size={38} showOnline />
            {post.sub_profiles ? (
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-bold">
                  {post.sub_profiles.display_name || post.sub_profiles.username}
                </span>
                <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  @{post.sub_profiles.username} · by @{post.profiles.username}
                  <VerifiedBadge verified={post.profiles.is_verified} size={12} />
                </span>
              </span>
            ) : (
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="flex items-center gap-1 truncate font-bold">
                  {post.profiles.display_name || post.profiles.username}
                  <VerifiedBadge verified={post.profiles.is_verified} />
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  @{post.profiles.username}
                </span>
              </span>
            )}
          </Link>
        )}
        {post.profiles && meId !== post.user_id && (
          <div className="flex shrink-0 flex-col items-end gap-1">
            <button
              type="button"
              onClick={() => {
                if (!creatorFollowed && !creatorFollowRequested && !followCreator.isPending)
                  followCreator.mutate();
              }}
              disabled={followCreator.isPending || creatorFollowed || creatorFollowRequested}
              className={cn(
                "min-w-[82px] rounded-full bg-blue-700 px-3 py-1 text-[11px] font-extrabold text-white shadow-sm",
                (creatorFollowed || creatorFollowRequested) && "bg-blue-700/70",
              )}
            >
              {followCreator.isPending
                ? "..."
                : creatorFollowRequested
                  ? "REQUESTED"
                  : creatorFollowed
                    ? "FOLLOWING"
                    : "FOLLOW"}
            </button>
            <span className="text-[10px] font-bold text-muted-foreground">
              {timeAgo(post.created_at)}
            </span>
          </div>
        )}
        {(!post.profiles || meId === post.user_id) && (
          <span className="shrink-0 text-xs font-bold text-muted-foreground">
            {timeAgo(post.created_at)}
          </span>
        )}
      </div>
      {post.location && (
        <Link
          to="/explore"
          search={{ location: post.location }}
          className="flex items-center gap-1 px-3 pb-3 text-xs font-semibold text-primary"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="[overflow-wrap:anywhere]">{post.location}</span>
        </Link>
      )}
      {soundAttribution && (
        <div className="space-y-2 bg-background px-3 pb-3 pt-2 text-xs font-bold text-foreground">
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true">♫</span>
            <span className="font-extrabold text-foreground">{soundAttribution}</span>
          </div>
          {attachedSoundUrl && (
            <audio controls preload="none" src={attachedSoundUrl} className="h-9 w-full max-w-sm" />
          )}
        </div>
      )}
      {post.post_type === "text" ? (
        <div
          className={cn(
            immersive &&
              "flex min-h-0 flex-1 items-center justify-center overflow-y-auto border-y-2 border-ink bg-black px-5 py-8",
          )}
        >
          <TextPost text={post.caption ?? ""} background={post.bg_gradient} />
        </div>
      ) : (
        <div
          className={cn(
            "w-full border-0 bg-black",
            immersive ? "min-h-0 flex-1 aspect-auto" : "h-auto",
          )}
          onDoubleClick={() => !isLiked && toggleLike.mutate(true)}
        >
          {deferMedia ? (
            <button
              type="button"
              onClick={() => setDataSaverMediaLoaded(true)}
              className="flex h-full min-h-48 w-full flex-col items-center justify-center gap-2 bg-[#10233f] px-5 py-8 text-center text-white"
              aria-label={videoPost ? "Load video" : "Load post photos"}
            >
              <span className="text-3xl" aria-hidden="true">
                {videoPost ? "▶" : "▧"}
              </span>
              <span className="font-bold">Data Saver is on</span>
              <span className="text-sm text-white/75">
                Tap to load {videoPost ? "this video" : mediaItems.length + " photos"}.
              </span>
            </button>
          ) : post.view_once && meId !== post.user_id && !viewOnceUrl ? (
            <button
              type="button"
              onClick={() => void openViewOnce()}
              disabled={!!viewOnceReceipt || viewOnceOpened}
              className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 bg-neutral-950 text-white"
            >
              <span className="text-5xl">😂</span>
              <span className="text-lg font-extrabold">
                {viewOnceReceipt || viewOnceOpened ? "Already opened" : "VIEW ONCE"}
              </span>
              <span className="text-sm">
                {viewOnceReceipt || viewOnceOpened
                  ? "You can’t open this again."
                  : "Tap to view once."}
              </span>
            </button>
          ) : videoPost ? (
            <video
              src={mediaSource ?? undefined}
              controls
              muted
              playsInline
              autoPlay={immersive}
              preload="metadata"
              aria-label={post.alt_text || post.caption || "Video post"}
              className="atfun-camera-media h-auto w-full bg-muted object-contain"
            />
          ) : (
            activeMedia && (
              <div
                className={cn("relative w-full", immersive && "h-full")}
                onTouchStart={handleMediaTouchStart}
                onTouchEnd={handleMediaTouchEnd}
              >
                <img
                  src={post.view_once && meId !== post.user_id ? (viewOnceUrl ?? "") : activeMedia}
                  alt={post.alt_text || post.caption || "Post"}
                  className={cn(
                    "atfun-camera-media block w-full",
                    immersive ? "h-full object-contain" : "h-auto object-contain",
                  )}
                  loading="lazy"
                  decoding="async"
                />
                {mediaItems.length > 1 && (
                  <div className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-xs font-bold text-white">
                    {mediaIndex + 1}/{mediaItems.length}
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() =>
                        setMediaIndex(
                          (index) => (index - 1 + mediaItems.length) % mediaItems.length,
                        )
                      }
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setMediaIndex((index) => (index + 1) % mediaItems.length)}
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}
      <div
        className={cn(
          "space-y-3 bg-background px-4 py-4 font-bold text-foreground",
          immersive && "shrink-0 py-2",
        )}
      >
        <div className="flex items-center justify-end gap-5">
          <button
            onClick={() => toggleLike.mutate(!isLiked)}
            aria-label={isLiked ? "Unlike" : "Like"}
            className="inline-flex items-center gap-1 text-foreground transition-transform active:scale-125"
          >
            <Heart
              className={cn("h-6 w-6", isLiked ? "fill-rose-500 text-rose-500" : "text-foreground")}
            />
            <span className="text-xs">{compactCount(likeCount)}</span>
          </button>
          <span className="inline-flex items-center gap-1 text-xs">
            <Eye className="h-5 w-5" />
            {compactCount(viewCount)}
          </span>
          {post.allow_comments !== false && (
            <button
              onClick={() => setShowComments((s) => !s)}
              aria-label="Comments"
              className="inline-flex items-center gap-1 text-foreground"
            >
              <MessageCircle className="h-6 w-6 text-foreground" />
              <span className="text-xs">{compactCount(commentCount)}</span>
            </button>
          )}
          {post.allow_sharing !== false && (
            <button
              onClick={onShare}
              aria-label="Share post"
              className="inline-flex items-center gap-1 text-foreground transition-transform active:scale-110"
            >
              <Share2 className="h-6 w-6 text-foreground" />
              <span className="text-xs">0</span>
            </button>
          )}
          {(post.allow_remix !== false || isReposted) && (
            <button
              onClick={() => void toggleRepost()}
              aria-label={isReposted ? "Remove repost" : "Repost"}
              aria-pressed={isReposted}
              className="inline-flex shrink-0 items-center gap-1 text-foreground transition-transform active:scale-110"
            >
              <Repeat2 className="h-6 w-6" />
              <span className="text-xs">{compactCount(repostCount)}</span>
            </button>
          )}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMoreOpen((value) => !value)}
              aria-label="More post options"
              aria-expanded={moreOpen}
              className="grid h-8 w-8 place-items-center rounded-full text-foreground hover:bg-muted"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
            {moreOpen && (
              <div className="absolute bottom-full right-0 z-30 mb-2 min-w-40 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    void toggleSaved();
                  }}
                  aria-pressed={isSaved}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                >
                  <Bookmark className={cn("h-4 w-4", isSaved && "fill-amber-400 text-amber-400")} />
                  {isSaved ? "Remove from saved" : "Save post"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    void navigator.clipboard
                      .writeText(
                        window.location.origin + "/feed#post-" + encodeURIComponent(post.id),
                      )
                      .then(
                        () => toast.success("Post link copied"),
                        () => toast.error("Could not copy post link"),
                      );
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                >
                  <Link2 className="h-4 w-4" /> Copy post link
                </button>
                {post.user_id === meId ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        setEditCaption(post.caption ?? "");
                        setEditOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                    >
                      <Pencil className="h-4 w-4" /> Edit post
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        void remove();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-destructive hover:bg-muted"
                    >
                      <Trash2 className="h-4 w-4" /> Delete post
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        void hidePost();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                    >
                      <EyeOff className="h-4 w-4" /> Hide post
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        setReporting(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted"
                    >
                      <Flag className="h-4 w-4" /> Report post
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {displayCaption && post.post_type !== "text" && (
          <div className="text-sm">
            <p
              className={cn("whitespace-pre-wrap break-words", !captionExpanded && "line-clamp-2")}
            >
              <Link
                to="/u/$username"
                params={{ username: post.profiles?.username ?? "" }}
                className="font-bold"
              >
                {post.profiles?.username}
              </Link>{" "}
              {(post.caption ?? "")
                .split(/(https?:\/\/[^\s]+|www\.[^\s]+|#[A-Za-z0-9_]+|@[A-Za-z0-9_]{2,30})/g)
                .map((part, index) =>
                  /^https?:\/\//i.test(part) || /^www\./i.test(part) ? (
                    <a
                      key={index}
                      href={part.startsWith("www.") ? `https://${part}` : part}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {part}
                    </a>
                  ) : part.startsWith("#") ? (
                    <Link
                      key={index}
                      to="/explore"
                      search={{ hashtag: part.slice(1) }}
                      className="font-semibold text-sky-300 hover:underline"
                    >
                      {part}
                    </Link>
                  ) : part.startsWith("@") ? (
                    <Link
                      key={index}
                      to="/u/$username"
                      params={{ username: part.slice(1) }}
                      className="font-semibold text-sky-300 hover:underline"
                    >
                      {part}
                    </Link>
                  ) : (
                    part
                  ),
                )}
            </p>
            {displayCaption.length > 110 && (
              <button
                type="button"
                onClick={() => setCaptionExpanded((expanded) => !expanded)}
                className="mt-1 text-xs font-extrabold uppercase text-sky-600 dark:text-sky-300"
              >
                {captionExpanded ? "SEE LESS" : "SEE MORE"}
              </button>
            )}
          </div>
        )}
        <Dialog open={showComments} onOpenChange={setShowComments} modal={false}>
          <DialogContent
            showCloseButton={false}
            showOverlay={false}
            className={`!top-auto !bottom-0 !left-1/2 !-translate-x-1/2 !translate-y-0 z-[70] !block !h-[80dvh] !max-h-[80dvh] w-full max-w-2xl overflow-hidden rounded-t-[20px] rounded-b-none border border-neutral-200 bg-white !p-0 text-neutral-950 shadow-2xl dark:border-neutral-800 dark:bg-black dark:text-white`}
          >
            <DialogTitle className="sr-only">Comments</DialogTitle>
            <Comments
              postId={post.id}
              postOwnerId={post.user_id}
              pinnedId={post.pinned_comment_id ?? null}
              meId={meId}
              onClose={() => setShowComments(false)}
            />
          </DialogContent>
        </Dialog>
        <PostShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          post={post}
          meId={meId}
          mediaUrls={mediaItems}
          isReel={immersive}
        />
      </div>

      {post.user_id === meId && (
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="max-w-md">
            <DialogTitle>Edit post</DialogTitle>
            <label className="mt-3 block text-sm font-semibold" htmlFor={`edit-post-${post.id}`}>
              Caption or text
            </label>
            {editMentionMatches.length > 0 && editMentionTerm !== null && (
              <div
                role="listbox"
                aria-label="Mention suggestions"
                className="mt-2 overflow-hidden rounded-xl border border-ink bg-card"
              >
                {editMentionMatches.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    role="option"
                    aria-selected="false"
                    onClick={() => insertEditMention(person.username)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent"
                  >
                    <span className="font-semibold">@{person.username}</span>
                    {person.display_name && (
                      <span className="truncate text-xs text-muted-foreground">
                        {person.display_name}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
            <textarea
              id={`edit-post-${post.id}`}
              value={editCaption}
              onChange={(event) => updateEditCaption(event.target.value)}
              maxLength={2200}
              rows={5}
              className="mt-2 w-full rounded-xl border-2 border-ink bg-background p-3"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="button" disabled={savingEdit} onClick={() => void saveEdit()}>
                {savingEdit ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {post.user_id !== meId && (
        <ReportDialog
          open={reporting}
          onOpenChange={setReporting}
          meId={meId}
          target={{ kind: "post", postId: post.id }}
        />
      )}
    </article>
  );
}

function PostShareDialog({
  open,
  onOpenChange,
  post,
  meId,
  mediaUrls,
  isReel,
  musicLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: PostRow;
  meId: string;
  mediaUrls: string[];
  isReel: boolean;
  musicLabel?: string | undefined;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [status, setStatus] = useState("");
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [friendSearch, setFriendSearch] = useState("");
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const { data: friends = [], isLoading: friendsLoading } = useQuery({
    queryKey: ["share-friends", meId],
    enabled: open && friendsOpen,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .neq("id", meId)
        .order("username")
        .limit(60);
      if (error) throw error;
      return profilesFromRows(data);
    },
  });

  useEffect(() => {
    if (!open) {
      setFriendsOpen(false);
      setFriendSearch("");
      return;
    }
    let active = true;
    setFiles([]);
    setPreparing(true);
    setStatus("Preparing post media…");
    void (async () => {
      const ready: File[] = [];
      for (const [index, url] of mediaUrls.slice(0, 10).entries()) {
        try {
          const response = await fetch(url);
          if (!response.ok) continue;
          const blob = await response.blob();
          const mime = blob.type || "image/jpeg";
          const subtype = mime.split("/")[1] ?? "jpg";
          const extension = (subtype.split(";")[0] ?? "jpg").replace("jpeg", "jpg");
          ready.push(
            new File([blob], `ATFUN-post-${post.id.slice(0, 8)}-${index + 1}.${extension}`, {
              type: mime,
              lastModified: Date.now(),
            }),
          );
        } catch {
          // A media URL can expire while the share panel is open; the link remains shareable.
        }
      }
      if (!active) return;
      setFiles(ready);
      setPreparing(false);
      setStatus(
        ready.length
          ? `${ready.length} media file(s) ready to share or download.`
          : "No local media file was available; you can still share the post text and link.",
      );
    })();
    return () => {
      active = false;
    };
  }, [open, post.id, mediaUrls]);

  const title = `${isReel ? "Reel" : "Post"} by @${post.profiles?.username ?? "member"} — ATFUN`;
  const caption = [
    post.caption ?? "",
    post.location ? `📍 ${post.location}` : "",
    musicLabel ? `🎵 ${musicLabel}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  function getShareUrl() {
    const route = isReel ? "/reels" : "/feed";
    return `${window.location.origin}${route}#post-${encodeURIComponent(post.id)}`;
  }
  async function shareToApps() {
    try {
      const url = getShareUrl();
      const text = [caption, url].filter(Boolean).join("\n\n");
      const payload: ShareData = { title, text, url };
      try {
        if (files.length && navigator.canShare?.({ files })) payload.files = files;
      } catch {
        // Some browsers expose canShare but reject file checks.
      }
      if (navigator.share) {
        await navigator.share(payload);
      } else {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          toast.success("Post link copied — paste it into any app.");
        } else {
          window.prompt("Copy this ATFUN post link:", text);
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const fallback = [caption, getShareUrl()].filter(Boolean).join("\n\n");
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(fallback);
          toast.success("Share menu unavailable — post link copied instead.");
        } else {
          window.prompt("Copy this ATFUN post link:", fallback);
        }
      } catch {
        window.prompt("Copy this ATFUN post link:", fallback);
      }
    }
  }
  async function copyLink() {
    try {
      const url = getShareUrl();
      const text = [caption, url].filter(Boolean).join("\n\n");
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast.success("Post link and caption copied.");
      } else {
        window.prompt("Copy this ATFUN post link:", text);
      }
    } catch {
      window.prompt(
        "Copy this ATFUN post link:",
        [caption, getShareUrl()].filter(Boolean).join("\n\n"),
      );
    }
  }
  function downloadFiles() {
    if (!files.length) return;
    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    });
    toast.success(`${files.length} file(s) sent to your device downloads.`);
  }
  async function sendToFriend(friend: Profile) {
    if (sendingTo) return;
    setSendingTo(friend.id);
    try {
      const url = getShareUrl();
      const message = `${caption ? `${caption}\n\n` : ""}View this post on ATFUN: ${url}`.slice(
        0,
        1000,
      );
      const { error } = await supabase.from("messages").insert({
        sender_id: meId,
        recipient_id: friend.id,
        body: message,
      });
      if (error) throw error;
      toast.success(`Post link sent to @${friend.username}.`);
      onOpenChange(false);
    } catch (error) {
      const e = error as { code?: string; message?: string };
      toast.error(
        e.code === "42501"
          ? "You can't message this person."
          : e.message || "Could not send this post.",
      );
    } finally {
      setSendingTo(null);
    }
  }
  const normalizedSearch = friendSearch.trim().toLocaleLowerCase();
  const visibleFriends = friends.filter((friend) =>
    [friend.username, friend.display_name ?? ""].some((value) =>
      value.toLocaleLowerCase().includes(normalizedSearch),
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!top-auto !bottom-0 !left-1/2 !-translate-x-1/2 !translate-y-0 max-h-[88dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[20px] rounded-b-none border border-blue-200/60 bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#1e40af] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white shadow-2xl sm:!top-1/2 sm:!bottom-auto sm:!-translate-y-1/2 sm:rounded-[20px]">
        <div className="flex items-center justify-between gap-3">
          <DialogTitle className="text-lg font-extrabold">
            {isReel ? "Share this reel" : "Share this post"}
          </DialogTitle>
        </div>
        <p className="my-3 text-sm text-[#eff6ff]" role="status" aria-live="polite">
          {preparing ? "Preparing post media…" : status}
        </p>
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-blue-200/25 bg-[#172554]/40 p-2.5">
          <Button
            className="col-span-2 min-h-11 border-2 border-[#bfdbfe] bg-white font-extrabold text-[#1e40af] shadow-md hover:bg-white/90"
            disabled={preparing}
            onClick={() => void shareToApps()}
          >
            Share to apps
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 border border-[#93c5fd] bg-[#2563eb] font-extrabold text-white hover:bg-[#1d4ed8]"
            disabled={preparing || files.length === 0}
            onClick={downloadFiles}
          >
            <Download className="mr-2 h-4 w-4" /> Download media
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 border border-[#93c5fd] bg-[#2563eb] font-extrabold text-white hover:bg-[#1d4ed8]"
            onClick={() => void copyLink()}
          >
            Copy post link
          </Button>
          <Button
            type="button"
            variant="outline"
            className="col-span-2 min-h-11 border border-[#93c5fd] bg-[#2563eb] font-extrabold text-white hover:bg-[#1d4ed8]"
            onClick={() => setFriendsOpen((value) => !value)}
          >
            Send in ATFUN
          </Button>
        </div>
        {friendsOpen && (
          <section className="mt-4 max-h-[260px] overflow-y-auto rounded-xl border border-purple-200/45 bg-[#24084f]/40 p-3 text-white">
            <h3 className="text-sm font-bold">Send this post to an ATFUN account</h3>
            <input
              type="search"
              value={friendSearch}
              onChange={(event) => setFriendSearch(event.target.value)}
              placeholder="Search members"
              aria-label="Search members to share with"
              className="mt-2 h-10 w-full rounded-xl border border-blue-200/60 bg-[#1e3a8a] px-3 text-sm text-white outline-none placeholder:text-blue-100/70 focus-visible:ring-2 focus-visible:ring-blue-200"
            />
            <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
              {friendsLoading && (
                <p className="p-3 text-sm text-blue-100">Loading ATFUN accounts…</p>
              )}
              {!friendsLoading && visibleFriends.length === 0 && (
                <p className="p-3 text-sm text-blue-100">No matching ATFUN accounts found.</p>
              )}
              {visibleFriends.map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  disabled={!!sendingTo}
                  onClick={() => void sendToFriend(friend)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#bfdbfe] bg-white px-2 py-2 text-left text-[#241044] hover:bg-[#f5f3ff] disabled:opacity-50"
                >
                  <UserAvatar profile={friend} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">
                      {friend.display_name || friend.username}
                    </span>
                    <span className="block truncate text-xs text-[#5b4778]">
                      @{friend.username}
                    </span>
                  </span>
                  <span className="text-xs font-extrabold text-[#6d28d9]">
                    {sendingTo === friend.id ? "Sending…" : "Send"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
        <p className="mt-4 text-xs leading-relaxed text-[#eff6ff]">
          Share to apps opens your phone’s share menu. Available apps and media attachments depend
          on your device and browser. The copied link opens this post or Reel in ATFUN.
        </p>
      </DialogContent>
    </Dialog>
  );
}

type CommentRow = {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  parent_id: string | null;
  deleted_at: string | null;
  created_at: string;
  profiles: { username: string; display_name: string | null } | null;
  comment_likes: { user_id: string }[];
};

function Comments({
  postId,
  postOwnerId,
  pinnedId,
  meId,
  onClose,
}: {
  postId: string;
  postOwnerId: string;
  pinnedId: string | null;
  meId: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [sort, setSort] = useState<"newest" | "oldest" | "top">("newest");
  const [editingComment, setEditingComment] = useState<CommentRow | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<string[]>([]);
  const [mentionTerm, setMentionTerm] = useState<string | null>(null);
  const [mentionMatches, setMentionMatches] = useState<
    { id: string; username: string; display_name: string | null }[]
  >([]);
  const [reportingComment, setReportingComment] = useState<CommentRow | null>(null);
  const [reportCategory, setReportCategory] = useState<string>("abuse");
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const isOwner = meId === postOwnerId;
  const dragStartY = useRef<number | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const stickerInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [fullScreenCommentImage, setFullScreenCommentImage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      recorderRef.current = null;
      recordingChunksRef.current = [];
    };
  }, []);

  async function uploadCommentImage(file: File, kind: "photo" | "sticker") {
    const extension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "";
    const supportedStickerExtensions = ["webp", "gif", "png", "jpg", "jpeg", "apng", "avif"];
    const isImage =
      file.type.startsWith("image/") || supportedStickerExtensions.includes(extension);
    if (!isImage) {
      toast.error("Choose an image sticker saved or exported from WhatsApp, TikTok, or Instagram.");
      return;
    }
    setAttachmentBusy(true);
    try {
      const safeExtension = extension || (file.type === "image/webp" ? "webp" : "png");
      const contentType =
        file.type ||
        (safeExtension === "webp"
          ? "image/webp"
          : safeExtension === "gif"
            ? "image/gif"
            : safeExtension === "apng"
              ? "image/apng"
              : safeExtension === "avif"
                ? "image/avif"
                : safeExtension === "jpg" || safeExtension === "jpeg"
                  ? "image/jpeg"
                  : "image/png");
      const path =
        "comments/" + postId + "/" + meId + "/" + crypto.randomUUID() + "." + safeExtension;
      const { error } = await supabase.storage
        .from("media")
        .upload(path, file, { contentType, upsert: false });
      if (error) throw error;
      const { data: urlData, error: urlError } = await supabase.storage
        .from("media")
        .createSignedUrl(path, 60 * 60 * 24 * 7);
      if (urlError) throw urlError;
      const label = kind === "sticker" ? "🖼️ Sticker" : "📷 Photo";
      setBody((current) =>
        (current + (current.trim() ? "\n" : "") + label + ": " + urlData.signedUrl).slice(0, 5000),
      );
      toast.success(kind === "sticker" ? "Sticker imported and attached" : "Photo attached");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload the image.");
    } finally {
      setAttachmentBusy(false);
    }
  }

  async function toggleVoiceRecording() {
    const activeRecorder = recorderRef.current;
    if (activeRecorder && activeRecorder.state !== "inactive") {
      activeRecorder.stop();
      return;
    }
    if (!window.isSecureContext) {
      toast.error("Microphone access requires a secure connection (HTTPS).");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice recording is not supported on this device or browser.");
      return;
    }

    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) recordingChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        stream?.getTracks().forEach((track) => track.stop());
        recorderRef.current = null;
        setRecording(false);
        toast.error("Recording failed. Please check microphone permission and try again.");
      };
      recorder.onstop = async () => {
        const audioStream = stream;
        audioStream?.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (recorderRef.current === recorder) recorderRef.current = null;

        const actualType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(recordingChunksRef.current, { type: actualType });
        recordingChunksRef.current = [];
        if (!blob.size) {
          toast.error("No audio was captured. Please try recording again.");
          return;
        }
        if (blob.size > 20 * 1024 * 1024) {
          toast.error("Voice comments must be 20 MB or smaller. Please record a shorter note.");
          return;
        }

        setAttachmentBusy(true);
        try {
          const extension = actualType.includes("mp4")
            ? "m4a"
            : actualType.includes("ogg")
              ? "ogg"
              : "webm";
          const path = `comments/${postId}/${meId}/${crypto.randomUUID()}.${extension}`;
          const { error } = await supabase.storage
            .from("media")
            .upload(path, blob, { contentType: actualType, upsert: false });
          if (error) throw error;
          const { data: urlData, error: urlError } = await supabase.storage
            .from("media")
            .createSignedUrl(path, 60 * 60 * 24 * 7);
          if (urlError) throw urlError;
          setBody((current) =>
            `${current}${current.trim() ? "\n" : ""}🎤 Voice note: ${urlData.signedUrl}`.slice(
              0,
              5000,
            ),
          );
          toast.success("Voice note attached. Send your comment to share it.");
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Could not upload the voice note.");
        } finally {
          setAttachmentBusy(false);
        }
      };

      recorder.start(1000);
      setRecording(true);
      toast.success("Recording started. Tap the microphone again to finish.");
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      recorderRef.current = null;
      setRecording(false);
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        toast.error(
          "Microphone permission is blocked. Allow microphone access in your browser or app settings.",
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        toast.error("No microphone was found on this device.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        toast.error(
          "The microphone is busy or unavailable. Close other apps using it and try again.",
        );
      } else {
        toast.error(
          "Could not start voice recording. Please check microphone access and try again.",
        );
      }
    }
  }
  function handleSheetTouchStart(event: TouchEvent<HTMLDivElement>) {
    dragStartY.current = event.touches[0]?.clientY ?? null;
  }

  function handleSheetTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (dragStartY.current === null) return;
    const distance = (event.changedTouches[0]?.clientY ?? dragStartY.current) - dragStartY.current;
    dragStartY.current = null;
    if (distance > 90) onClose();
  }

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
        .neq("id", meId)
        .order("username")
        .limit(6);
      if (!active) return;
      setMentionMatches(error ? [] : (data ?? []));
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mentionTerm, meId]);

  function updateCommentBody(value: string) {
    const next = value.slice(0, 5000);
    setBody(next);
    const match = next.match(/(?:^|\s)@([a-zA-Z0-9_]{0,20})$/);
    setMentionTerm(match?.[1] ?? null);
  }

  function insertCommentMention(username: string) {
    setBody((current) =>
      current.replace(
        /(?:^|\s)@[a-zA-Z0-9_]{0,20}$/,
        (token) =>
          `${token.startsWith(" ") ? " " : token.startsWith("\\n") ? "\\n" : ""}@${username} `,
      ),
    );
    setMentionTerm(null);
    setMentionMatches([]);
  }

  const {
    data,
    isLoading,
    isError,
    error: commentsError,
    refetch,
  } = useQuery({
    queryKey: ["comments", postId],
    retry: false,
    queryFn: async () => {
      // Fetch comments first, then hydrate profiles and likes separately.
      // This avoids PostgREST relationship-join failures from blocking the
      // entire comment list when a project's FK relationship cache is stale.
      // Select only columns created in the base schema. Optional threading
      // and moderation columns are added by later migrations and must not
      // make the entire comments panel fail on an older Supabase project.
      const { data: rows, error } = await supabase
        .from("comments")
        .select("id, post_id, user_id, body, created_at")
        .eq("post_id", postId)
        .order("created_at", { ascending: false });
      if (error) {
        console.error("[ATFUN comments] Failed to load comments", {
          postId,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        });
        throw error;
      }
      const comments = (rows ?? []).map((comment) => ({
        ...comment,
        parent_id: null,
        deleted_at: null,
      }));
      if (comments.length === 0) return [] as CommentRow[];

      const userIds = [...new Set(comments.map((comment) => comment.user_id))];
      const commentIds = comments.map((comment) => comment.id);
      // Profile and reaction data are optional enhancements. A missing or
      // restricted comment_likes table must never prevent the comments panel
      // itself from opening and displaying the comments returned above.
      const [profilesResult, likesResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url, is_verified")
          .in("id", userIds),
        supabase.from("comment_likes").select("comment_id, user_id").in("comment_id", commentIds),
      ]);

      const profilesById = new Map(
        (profilesResult.error ? [] : (profilesResult.data ?? [])).map((profile) => [
          profile.id,
          profile,
        ]),
      );
      const likesByComment = new Map<string, { user_id: string }[]>();
      for (const like of likesResult.error ? [] : (likesResult.data ?? [])) {
        const likes = likesByComment.get(like.comment_id) ?? [];
        likes.push({ user_id: like.user_id });
        likesByComment.set(like.comment_id, likes);
      }
      return comments.map((comment) => ({
        ...comment,
        profiles: profilesById.get(comment.user_id) ?? null,
        comment_likes: likesByComment.get(comment.id) ?? [],
      })) as unknown as CommentRow[];
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["comments", postId] });
    void qc.invalidateQueries({ queryKey: ["posts"] });
  };

  useEffect(() => {
    const refreshComments = () => {
      void qc.invalidateQueries({ queryKey: ["comments", postId] });
      void qc.invalidateQueries({ queryKey: ["posts"] });
    };
    const channel = supabase
      .channel(`post-comments-${postId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `post_id=eq.${postId}` },
        refreshComments,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comment_likes" },
        refreshComments,
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [postId, qc]);

  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("comments").insert({
        post_id: postId,
        user_id: meId,
        body: body.trim(),
        parent_id: replyTo?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      setMentionTerm(null);
      setMentionMatches([]);
      setReplyTo(null);
      toast.success("Comment posted");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const editComment = useMutation({
    mutationFn: async () => {
      if (!editingComment || !body.trim()) return;
      const { error } = await supabase
        .from("comments")
        .update({ body: body.trim() })
        .eq("id", editingComment.id)
        .eq("user_id", meId);
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      setEditingComment(null);
      toast.success("Comment updated");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const likeComment = useMutation({
    mutationFn: async ({ commentId, next }: { commentId: string; next: boolean }) => {
      const q = next
        ? supabase.from("comment_likes").insert({ comment_id: commentId, user_id: meId })
        : supabase.from("comment_likes").delete().eq("comment_id", commentId).eq("user_id", meId);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });

  const softDelete = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase
        .from("comments")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Comment moved to Recently Deleted");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const restore = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase
        .from("comments")
        .update({ deleted_at: null })
        .eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Comment restored");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pin = useMutation({
    mutationFn: async (commentId: string | null) => {
      const { error } = await supabase
        .from("posts")
        .update({ pinned_comment_id: commentId })
        .eq("id", postId);
      if (error) throw error;
    },
    onSuccess: (_data, id) => {
      toast.success(id ? "Comment pinned" : "Comment unpinned");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const all = data ?? [];
  const roots = all.filter((comment) => !comment.parent_id);
  const repliesOf = (id: string) => all.filter((comment) => comment.parent_id === id);
  const pinned = pinnedId
    ? all.find((comment) => comment.id === pinnedId && !comment.deleted_at)
    : undefined;
  const orderedRoots = [...roots].sort((a, b) => {
    if (sort === "top") {
      const likeDifference = b.comment_likes.length - a.comment_likes.length;
      if (likeDifference !== 0) return likeDifference;
    }
    return sort === "oldest"
      ? new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      : new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
  const ordered = pinned
    ? [pinned, ...orderedRoots.filter((comment) => comment.id !== pinned.id)]
    : orderedRoots;
  function CommentItem({ comment, depth = 0 }: { comment: CommentRow; depth?: number }) {
    const liked = comment.comment_likes.some((like) => like.user_id === meId);
    const canDelete = comment.user_id === meId || isOwner;
    const isPinned = comment.id === pinnedId && !comment.deleted_at;
    const profile = comment.profiles as unknown as Profile | null;
    return (
      <article
        className={cn(
          "border-b border-neutral-200 dark:border-neutral-800 px-0 py-2.5 text-neutral-950 dark:text-white",
          depth > 0 &&
            "ml-7 border-l-2 border-l-neutral-300 bg-neutral-50 dark:border-l-neutral-700 dark:bg-neutral-900 pl-2",
        )}
      >
        <div className="flex min-h-8 items-center gap-1.5">
          <UserAvatar profile={profile} size={34} />
          <div className="flex min-w-0 flex-1 flex-col justify-center leading-tight">
            <span className="truncate text-[13px] font-extrabold tracking-tight text-neutral-950 dark:text-white">
              {profile?.display_name?.trim() || profile?.username || "ATFUN member"}
            </span>
            <Link
              to="/u/$username"
              params={{ username: profile?.username ?? "" }}
              className="truncate text-[11px] font-extrabold tracking-tight text-blue-600 hover:underline dark:text-blue-400"
            >
              @{profile?.username ?? "member"}
            </Link>
          </div>
          <span className="shrink-0 text-[10px] text-neutral-500 dark:text-neutral-400">
            {timeAgo(comment.created_at)}
          </span>
          {isPinned && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-1 text-[10px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
              <Pin className="h-3 w-3" /> Pinned
            </span>
          )}
        </div>
        <div className="mt-0.5 min-w-0 break-words pl-[40px] text-[13px] font-semibold leading-snug tracking-tight text-neutral-950 dark:text-white">
          {comment.deleted_at ? (
            <span className="italic text-neutral-500 dark:text-neutral-400">Comment deleted</span>
          ) : (
            comment.body.split("\n").map((line, lineIndex) => {
              const stickerMatch = line.match(/^🖼️ Sticker:\s*(https?:\/\/\S+)/);
              const photoMatch = line.match(/^📷 Photo:\s*(https?:\/\/\S+)/);
              const voiceMatch = line.match(/^🎤 Voice note:\s*(https?:\/\/\S+)/);
              const mediaUrl = stickerMatch?.[1] || photoMatch?.[1];
              if (voiceMatch) {
                return (
                  <audio
                    key={lineIndex}
                    controls
                    preload="metadata"
                    src={voiceMatch[1]}
                    className="my-1 h-9 w-full max-w-[260px]"
                  />
                );
              }
              if (mediaUrl) {
                return (
                  <button
                    key={lineIndex}
                    type="button"
                    onClick={() => setFullScreenCommentImage(mediaUrl)}
                    aria-label="View comment image full screen"
                    className="my-1 inline-flex max-w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <img
                      src={mediaUrl}
                      alt={stickerMatch ? "Imported comment sticker" : "Comment photo"}
                      loading="lazy"
                      className="h-20 w-20 max-h-20 max-w-20 rounded-xl object-contain"
                    />
                  </button>
                );
              }
              return (
                <span key={lineIndex} className="block whitespace-pre-wrap">
                  {line
                    .split(/(https?:\/\/[^\s]+|www\.[^\s]+|#[A-Za-z0-9_]+|@[A-Za-z0-9_.]{2,30})/g)
                    .map((part, index) =>
                      /^https?:\/\//i.test(part) || /^www\./i.test(part) ? (
                        <a
                          key={index}
                          href={part.startsWith("www.") ? `https://${part}` : part}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {part}
                        </a>
                      ) : part.startsWith("#") ? (
                        <Link
                          key={index}
                          to="/explore"
                          search={{ hashtag: part.slice(1) }}
                          className="font-bold text-neutral-500 dark:text-neutral-400 underline-offset-2 hover:underline"
                        >
                          {part}
                        </Link>
                      ) : part.startsWith("@") ? (
                        <Link
                          key={index}
                          to="/u/$username"
                          params={{ username: part.slice(1) }}
                          className="font-bold text-neutral-500 dark:text-neutral-400 underline-offset-2 hover:underline"
                        >
                          {part}
                        </Link>
                      ) : (
                        part
                      ),
                    )}
                </span>
              );
            })
          )}
        </div>
        {!comment.deleted_at && (
          <div className="mt-0.5 flex items-center justify-end pl-[40px]">
            <details className="relative">
              <summary
                className="cursor-pointer list-none rounded-lg px-2 py-1 text-lg font-black leading-none text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                aria-label="Comment options"
              >
                •••
              </summary>
              <div className="absolute right-0 top-8 z-20 grid min-w-32 gap-1 rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900 p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(comment.body)
                      .then(() => toast.success("Comment copied"))
                      .catch(() => toast.error("Could not copy comment"));
                  }}
                  className="rounded-lg px-3 py-2 text-left text-xs font-bold text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
                >
                  Copy
                </button>
                {comment.user_id === meId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingComment(comment);
                      setReplyTo(null);
                      setBody(comment.body);
                      setMentionTerm(null);
                      setMentionMatches([]);
                    }}
                    className="rounded-lg px-3 py-2 text-left text-xs font-bold text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
                  >
                    Edit
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => softDelete.mutate(comment.id)}
                    className="rounded-lg px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-neutral-100 dark:text-rose-300 dark:hover:bg-neutral-800"
                  >
                    Delete
                  </button>
                )}
                {isOwner && depth === 0 && (
                  <button
                    type="button"
                    onClick={() => pin.mutate(isPinned ? null : comment.id)}
                    className="rounded-lg px-3 py-2 text-left text-xs font-bold text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
                  >
                    {isPinned ? "Unpin" : "Pin"}
                  </button>
                )}
                {comment.user_id !== meId && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportingComment(comment);
                      setReportCategory("abuse");
                      setReportDetails("");
                    }}
                    className="rounded-lg px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-neutral-100 dark:text-rose-300 dark:hover:bg-neutral-800"
                  >
                    Report comment
                  </button>
                )}
              </div>
            </details>
          </div>
        )}

        <div className="mt-1 flex items-center justify-between pl-[40px] text-[11px] font-bold text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-4">
            {!comment.deleted_at && (
              <button
                type="button"
                onClick={() => {
                  setReplyTo(comment);
                  setEditingComment(null);
                  setBody(`@${comment.profiles?.username ?? "member"} `);
                  setMentionTerm(null);
                  setMentionMatches([]);
                }}
                className="hover:text-neutral-950 dark:hover:text-white"
              >
                Reply
              </button>
            )}
            {comment.deleted_at && canDelete && (
              <button
                type="button"
                onClick={() => restore.mutate(comment.id)}
                className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400"
              >
                <Undo2 className="h-3.5 w-3.5" /> Restore
              </button>
            )}
          </div>
          {!comment.deleted_at && (
            <button
              type="button"
              onClick={() => likeComment.mutate({ commentId: comment.id, next: !liked })}
              aria-label={liked ? "Unlike comment" : "Like comment"}
              aria-pressed={liked}
              className={cn(
                "inline-flex items-center gap-1",
                liked
                  ? "text-rose-500 dark:text-rose-300"
                  : "text-neutral-500 dark:text-neutral-400",
              )}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-current")} />
              {comment.comment_likes.length > 0 && comment.comment_likes.length}
            </button>
          )}
        </div>
        {repliesOf(comment.id).length > 0 && (
          <>
            <button
              type="button"
              aria-expanded={expandedReplies.includes(comment.id)}
              onClick={() =>
                setExpandedReplies((current) =>
                  current.includes(comment.id)
                    ? current.filter((id) => id !== comment.id)
                    : [...current, comment.id],
                )
              }
              className="ml-[40px] mt-1.5 rounded-full border border-blue-500 px-2.5 py-1 text-[10px] font-extrabold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
            >
              {expandedReplies.includes(comment.id) ? "HIDE REPLIES" : "SEE REPLIES"} (
              {repliesOf(comment.id).length})
            </button>
            {expandedReplies.includes(comment.id) &&
              repliesOf(comment.id).map((reply) => (
                <CommentItem key={reply.id} comment={reply} depth={depth + 1} />
              ))}
          </>
        )}
      </article>
    );
  }

  return (
    <section className="relative flex h-full min-h-0 flex-col border-2 border-blue-600 bg-white text-neutral-950 dark:bg-black dark:text-white">
      {fullScreenCommentImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen comment image"
          onClick={() => setFullScreenCommentImage(null)}
        >
          <button
            type="button"
            aria-label="Close full-screen image"
            onClick={() => setFullScreenCommentImage(null)}
            className="absolute left-4 top-4 z-[101] grid h-12 w-12 place-items-center rounded-full bg-black/70 text-white ring-2 ring-white/70"
          >
            <span className="text-4xl font-black leading-none">×</span>
          </button>
          <img
            src={fullScreenCommentImage}
            alt="Comment image full screen"
            className="max-h-full max-w-full select-none object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
      <header className="shrink-0 border-b-2 border-blue-500 bg-blue-700 px-3 pb-1.5 pt-1 text-white">
        <div className="mx-auto mb-1 h-1 w-9 rounded-full bg-white/80" />
        <div className="flex min-h-8 items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white hover:bg-white/15"
          >
            <span className="text-3xl font-black leading-none">×</span>
          </button>
          <h2 className="flex-1 text-center text-sm font-extrabold tracking-wide text-white">
            COMMENTS
          </h2>
          <label className="flex shrink-0 items-center gap-2 text-xs font-bold text-white">
            Sort
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as "newest" | "oldest" | "top")}
              className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-900 outline-none"
              aria-label="Sort comments"
            >
              <option value="newest">Newest</option>
              <option value="top">Top liked</option>
              <option value="oldest">Oldest</option>
            </select>
          </label>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        {isLoading && (
          <p className="py-8 text-center text-sm text-neutral-700 dark:text-neutral-300/70">
            Loading comments…
          </p>
        )}
        {isError && (
          <p
            role="alert"
            className="py-8 text-center text-sm text-neutral-700 dark:text-neutral-300"
          >
            Comments couldn’t load:{" "}
            {commentsError instanceof Error ? commentsError.message : "Unknown database error"}.
            <button
              type="button"
              onClick={() => void refetch()}
              className="ml-2 underline underline-offset-2"
            >
              Retry
            </button>
          </p>
        )}
        {!isLoading && !isError && ordered.length === 0 && (
          <p className="py-10 text-center text-sm text-neutral-700 dark:text-neutral-300/75">
            No comments yet. Start the conversation.
          </p>
        )}
        {ordered.map((comment) => (
          <CommentItem key={comment.id} comment={comment} />
        ))}
      </div>
      <footer className="shrink-0 border-t-2 border-blue-500 bg-blue-700 px-3 pb-[max(4px,env(safe-area-inset-bottom))] pt-1 text-white">
        {(replyTo || editingComment) && (
          <div className="mb-2 flex items-center justify-between rounded-xl bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-xs text-neutral-950 dark:text-white">
            <span>
              {editingComment ? (
                "Editing your comment"
              ) : (
                <>
                  Replying to{" "}
                  <b className="text-blue-600 dark:text-blue-400">
                    @{replyTo?.profiles?.username ?? "member"}
                  </b>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setReplyTo(null);
                setEditingComment(null);
                setBody("");
                setMentionTerm(null);
                setMentionMatches([]);
              }}
              className="font-bold text-neutral-500 dark:text-neutral-400"
            >
              Cancel
            </button>
          </div>
        )}
        {mentionMatches.length > 0 && mentionTerm !== null && !editingComment && (
          <div
            role="listbox"
            aria-label="Mention suggestions"
            className="mb-2 max-h-36 overflow-y-auto rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white p-1 shadow-lg dark:bg-neutral-900"
          >
            {mentionMatches.map((person) => (
              <button
                key={person.id}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => insertCommentMention(person.username)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
              >
                <span className="font-bold">@{person.username}</span>
                {person.display_name && (
                  <span className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {person.display_name}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="flex w-full min-w-0 items-center">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadCommentImage(file, "photo");
              event.currentTarget.value = "";
            }}
          />
          <input
            ref={stickerInputRef}
            type="file"
            accept="image/*,.webp,.gif,.apng,.avif"
            multiple
            className="hidden"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length) {
                void (async () => {
                  for (const file of files) await uploadCommentImage(file, "sticker");
                })();
              }
              event.currentTarget.value = "";
            }}
          />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!body.trim()) return;
              if (editingComment) {
                if (!editComment.isPending) editComment.mutate();
              } else if (!add.isPending) add.mutate();
            }}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-neutral-300 bg-neutral-100 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
          >
            {!editingComment && (
              <button
                type="button"
                disabled={attachmentBusy}
                onClick={() => photoInputRef.current?.click()}
                aria-label="Add photo to comment"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-blue-700 disabled:opacity-50 dark:bg-neutral-700 dark:text-blue-300"
              >
                <Plus className="h-6 w-6 stroke-[3]" />
              </button>
            )}
            {!editingComment && (
              <button
                type="button"
                disabled={attachmentBusy}
                onClick={() => stickerInputRef.current?.click()}
                aria-label="Import stickers from WhatsApp, TikTok, Instagram, or device"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-blue-700 disabled:opacity-50 dark:bg-neutral-700 dark:text-blue-300"
              >
                <Sticker className="h-5 w-5 stroke-[2.5]" />
              </button>
            )}
            <textarea
              value={body}
              onChange={(event) => updateCommentBody(event.target.value)}
              placeholder={
                editingComment
                  ? "Edit your comment…"
                  : replyTo
                    ? "Write a reply…"
                    : "Write a comment…"
              }
              maxLength={5000}
              rows={1}
              aria-label={
                editingComment ? "Edit your comment" : replyTo ? "Write a reply" : "Write a comment"
              }
              className="min-h-9 max-h-24 min-w-0 flex-1 resize-y border-0 bg-transparent px-1 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-500 focus:ring-0 dark:text-white dark:placeholder:text-neutral-400"
            />
            {!editingComment && (
              <button
                type="button"
                onClick={() => void toggleVoiceRecording()}
                disabled={attachmentBusy}
                aria-label={recording ? "Stop voice recording" : "Record voice note"}
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-blue-700 text-white",
                  recording ? "bg-red-600" : "bg-blue-700",
                )}
              >
                {recording ? (
                  <Square className="h-4 w-4 fill-current" />
                ) : (
                  <Mic className="h-5 w-5 stroke-[2.5]" />
                )}
              </button>
            )}
            <button
              type="submit"
              disabled={!body.trim() || add.isPending || editComment.isPending || attachmentBusy}
              className="h-9 shrink-0 rounded-xl bg-blue-700 px-3 text-sm font-extrabold text-white shadow-sm disabled:opacity-40"
            >
              {editingComment
                ? editComment.isPending
                  ? "Saving…"
                  : "Save"
                : add.isPending
                  ? "Sending…"
                  : "Send"}
            </button>
          </form>
        </div>
        <p className="mt-0.5 text-right text-[9px] font-bold text-blue-100">
          {recording
            ? "Recording voice note…"
            : attachmentBusy
              ? "Uploading attachment…"
              : `${body.length}/5000`}
        </p>
      </footer>
      <Dialog
        open={Boolean(reportingComment)}
        onOpenChange={(open) => {
          if (!open && !reportBusy) setReportingComment(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl border-neutral-200 bg-white text-neutral-950 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white">
          <DialogTitle className="text-lg font-extrabold">Report comment</DialogTitle>
          <p className="text-sm text-neutral-700 dark:text-neutral-300/80">
            Your report is private and will be sent to ATFUN moderators for review.
          </p>
          {reportingComment && (
            <div className="rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 p-3">
              <p className="mb-1 text-xs font-bold text-neutral-500 dark:text-neutral-400">
                @{reportingComment.profiles?.username ?? "member"}'s comment
              </p>
              <p className="line-clamp-4 whitespace-pre-wrap break-words text-sm">
                {reportingComment.body}
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {REPORT_CATEGORIES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setReportCategory(value)}
                aria-pressed={reportCategory === value}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left text-xs font-bold",
                  reportCategory === value
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                    : "border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            value={reportDetails}
            onChange={(event) => setReportDetails(event.target.value.slice(0, 500))}
            rows={3}
            maxLength={500}
            placeholder="Add details (optional)"
            className="w-full rounded-xl border border-neutral-300 bg-neutral-100 px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:placeholder:text-neutral-400"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={reportBusy}
              onClick={() => setReportingComment(null)}
              className="rounded-xl px-4 py-2 text-sm font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={reportBusy || !reportingComment}
              onClick={async () => {
                if (!reportingComment || reportBusy) return;
                setReportBusy(true);
                const context = `Reported comment ${reportingComment.id}: ${reportingComment.body}`;
                const reason = [context, reportDetails.trim()]
                  .filter(Boolean)
                  .join("\\n\\n")
                  .slice(0, 500);
                const { error } = await fromPendingPostRelation("comment_reports").insert({
                  comment_id: reportingComment.id,
                  post_id: postId,
                  reporter_id: meId,
                  category: reportCategory,
                  reason,
                });
                setReportBusy(false);
                if (error?.code === "23505") {
                  toast.info("You have already reported this comment");
                  setReportingComment(null);
                  return;
                }
                if (error) {
                  toast.error(error.message);
                  return;
                }
                toast.success("Comment report sent to moderators");
                setReportingComment(null);
                setReportDetails("");
              }}
              className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-extrabold text-white dark:bg-white dark:text-black disabled:opacity-50"
            >
              {reportBusy ? "Sending…" : "Submit report"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
