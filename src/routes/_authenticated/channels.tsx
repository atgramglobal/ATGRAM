import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  ImagePlus,
  MessageCircle,
  Mic,
  Plus,
  Pencil,
  Radio,
  Send,
  Square,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ChatsHubNav } from "@/components/ChatsHubNav";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { supabase } from "@/integrations/supabase/client";

type Channel = {
  id: string;
  owner_id: string;
  handle: string;
  name: string;
  about: string;
  avatar_path: string | null;
  avatar_url?: string | null;
  created_at: string;
};
type ChannelFollow = { channel_id: string; follower_id: string };
type ChannelPost = {
  id: string;
  channel_id: string;
  author_id: string;
  body: string;
  media_path: string | null;
  media_type: string | null;
  created_at: string;
  media_url?: string | null;
};
type ChannelComment = {
  id: string;
  post_id: string;
  channel_id: string;
  user_id: string;
  body: string;
  created_at: string;
};
type ChannelProfile = { id: string; username: string; avatar_url: string | null };
const pendingChannelSchemaClient = supabase as any;

export const Route = createFileRoute("/_authenticated/channels")({
  head: () => ({
    meta: [
      { title: "Public Channels — ATFUN" },
      {
        name: "description",
        content: "Discover public ATFUN channels and follow their broadcasts.",
      },
      { property: "og:title", content: "Public Channels — ATFUN" },
      {
        property: "og:description",
        content: "Discover public ATFUN channels and follow their broadcasts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PublicChannels,
});

function PublicChannels() {
  const { userId } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEditChannel, setShowEditChannel] = useState(false);
  const [editChannelName, setEditChannelName] = useState("");
  const [editChannelHandle, setEditChannelHandle] = useState("");
  const [editChannelAbout, setEditChannelAbout] = useState("");
  const [channelName, setChannelName] = useState("");
  const [channelHandle, setChannelHandle] = useState("");
  const [channelAbout, setChannelAbout] = useState("");
  const [search, setSearch] = useState("");
  const [broadcast, setBroadcast] = useState("");
  const [broadcastMedia, setBroadcastMedia] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const broadcastInput = useRef<HTMLInputElement>(null);
  const channelAvatarInput = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingStream = useRef<MediaStream | null>(null);
  const recordingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const channels = useQuery<Channel[]>({
    queryKey: ["public-channels"],
    queryFn: async () => {
      const { data, error } = await pendingChannelSchemaClient
        .from("channels")
        .select("id,owner_id,handle,name,about,avatar_path,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      const rows = (data ?? []) as Channel[];
      const paths = rows.flatMap((channel) => (channel.avatar_path ? [channel.avatar_path] : []));
      const signed = paths.length
        ? await supabase.storage.from("media").createSignedUrls(paths, 60 * 60)
        : { data: [], error: null };
      if (signed.error) throw signed.error;
      let signedIndex = 0;
      return rows.map((channel) => ({
        ...channel,
        avatar_url: channel.avatar_path ? (signed.data?.[signedIndex++]?.signedUrl ?? null) : null,
      })) as Channel[];
    },
  });
  const follows = useQuery<ChannelFollow[]>({
    queryKey: ["channel-follows"],
    queryFn: async () => {
      const { data, error } = await pendingChannelSchemaClient
        .from("channel_follows")
        .select("channel_id,follower_id")
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as ChannelFollow[];
    },
  });

  const activeChannel = channels.data?.find((channel) => channel.id === activeChannelId) ?? null;
  const isFollowing = !!follows.data?.some(
    (follow) => follow.channel_id === activeChannelId && follow.follower_id === userId,
  );
  const visibleChannels = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (channels.data ?? []).filter(
      (channel) =>
        !query ||
        channel.name.toLocaleLowerCase().includes(query) ||
        channel.handle.toLocaleLowerCase().includes(query) ||
        channel.about.toLocaleLowerCase().includes(query),
    );
  }, [channels.data, search]);

  const posts = useQuery<ChannelPost[]>({
    queryKey: ["channel-posts", activeChannelId],
    enabled: !!activeChannelId,
    queryFn: async () => {
      if (!activeChannelId) return [];
      const { data, error } = await pendingChannelSchemaClient
        .from("channel_posts")
        .select("id,channel_id,author_id,body,media_path,media_type,created_at")
        .eq("channel_id", activeChannelId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const rows = (data ?? []) as ChannelPost[];
      const paths = rows.flatMap((post) => (post.media_path ? [post.media_path] : []));
      const signed = paths.length
        ? await supabase.storage.from("media").createSignedUrls(paths, 60 * 60)
        : { data: [], error: null };
      if (signed.error) throw signed.error;
      let signedIndex = 0;
      return rows.map((post) => ({
        ...post,
        media_url: post.media_path ? (signed.data?.[signedIndex++]?.signedUrl ?? null) : null,
      })) as ChannelPost[];
    },
  });
  const comments = useQuery<ChannelComment[]>({
    queryKey: ["channel-comments", activeChannelId],
    enabled: !!activeChannelId,
    queryFn: async () => {
      if (!activeChannelId) return [];
      const { data, error } = await pendingChannelSchemaClient
        .from("channel_post_comments")
        .select("id,post_id,channel_id,user_id,body,created_at")
        .eq("channel_id", activeChannelId)
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as ChannelComment[];
    },
  });
  const commenterIds = useMemo(
    () => [...new Set((comments.data ?? []).map((comment) => comment.user_id))],
    [comments.data],
  );
  useEffect(() => {
    const realtime = supabase
      .channel("atfun-public-channels-" + (activeChannelId ?? "directory"))
      .on("postgres_changes", { event: "*", schema: "public", table: "channels" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["public-channels"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "channel_follows" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["channel-follows"] });
      });
    if (activeChannelId) {
      realtime
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "channel_posts",
            filter: "channel_id=eq." + activeChannelId,
          },
          () => {
            void queryClient.invalidateQueries({ queryKey: ["channel-posts", activeChannelId] });
          },
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "channel_post_comments",
            filter: "channel_id=eq." + activeChannelId,
          },
          () => {
            void queryClient.invalidateQueries({ queryKey: ["channel-comments", activeChannelId] });
          },
        );
    }
    realtime.subscribe();
    return () => {
      void supabase.removeChannel(realtime);
    };
  }, [activeChannelId, queryClient]);

  const commenterProfiles = useQuery({
    queryKey: ["channel-commenter-profiles", commenterIds],
    enabled: commenterIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,username,avatar_url")
        .in("id", commenterIds);
      if (error) throw error;
      return (data ?? []) as ChannelProfile[];
    },
  });

  async function createChannel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const name = channelName.trim();
    const handle = channelHandle.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_.]{3,20}$/.test(handle)) {
      toast.error("Use 3–20 lowercase letters, numbers, dots or underscores for the handle.");
      return;
    }
    if (!name || name.length > 40) {
      toast.error("Channel names must be 1–40 characters.");
      return;
    }
    setBusy(true);
    const { data, error } = await pendingChannelSchemaClient
      .from("channels")
      .insert({ owner_id: userId, handle, name, about: channelAbout.trim().slice(0, 160) })
      .select("id")
      .single();
    setBusy(false);
    if (error) {
      toast.error(error.code === "23505" ? "That channel handle is already taken." : error.message);
      return;
    }
    setChannelName("");
    setChannelHandle("");
    setChannelAbout("");
    setShowCreate(false);
    await queryClient.invalidateQueries({ queryKey: ["public-channels"] });
    setActiveChannelId(data.id);
    toast.success("Your channel is ready.");
  }

  async function updateChannelAvatar(file: File | undefined) {
    if (!activeChannel || activeChannel.owner_id !== userId || !file || busy) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Channel photos must be 5 MB or smaller.");
      return;
    }
    setBusy(true);
    const extension =
      file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path =
      userId + "/channels/" + activeChannel.id + "/avatar-" + crypto.randomUUID() + "." + extension;
    const { error: uploadError } = await supabase.storage.from("media").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      setBusy(false);
      toast.error(uploadError.message);
      return;
    }
    const { error: updateError } = await pendingChannelSchemaClient
      .from("channels")
      .update({ avatar_path: path })
      .eq("id", activeChannel.id)
      .eq("owner_id", userId);
    if (updateError) {
      await supabase.storage.from("media").remove([path]);
      setBusy(false);
      toast.error(updateError.message);
      return;
    }
    if (activeChannel.avatar_path) {
      const { error: cleanupError } = await supabase.storage
        .from("media")
        .remove([activeChannel.avatar_path]);
      if (cleanupError) toast.error("Photo updated; the previous image could not be cleaned up.");
    }
    await queryClient.invalidateQueries({ queryKey: ["public-channels"] });
    setBusy(false);
    toast.success("Channel photo updated.");
  }

  function openChannelEditor(channel: Channel) {
    setEditChannelName(channel.name);
    setEditChannelHandle(channel.handle);
    setEditChannelAbout(channel.about);
    setShowEditChannel(true);
  }

  async function saveChannelEdits(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeChannel || activeChannel.owner_id !== userId || busy) return;
    const name = editChannelName.trim();
    const handle = editChannelHandle.trim().replace(/^@/, "").toLowerCase();
    const about = editChannelAbout.trim();
    if (!name || name.length > 40) {
      toast.error("Channel names must be 1–40 characters.");
      return;
    }
    if (!/^[a-z0-9_.]{3,20}$/.test(handle)) {
      toast.error("Use 3–20 lowercase letters, numbers, dots or underscores for the handle.");
      return;
    }
    if (about.length > 160) {
      toast.error("Channel descriptions must be 160 characters or fewer.");
      return;
    }
    setBusy(true);
    const { error } = await pendingChannelSchemaClient
      .from("channels")
      .update({ name, handle, about })
      .eq("id", activeChannel.id)
      .eq("owner_id", userId);
    setBusy(false);
    if (error) {
      toast.error(error.code === "23505" ? "That channel handle is already taken." : error.message);
      return;
    }
    setShowEditChannel(false);
    await queryClient.invalidateQueries({ queryKey: ["public-channels"] });
    toast.success("Channel details updated.");
  }

  async function deleteChannel() {
    if (!activeChannel || activeChannel.owner_id !== userId || busy) return;
    const confirmed = window.confirm(
      "Permanently delete this channel? All broadcasts, comments and followers will be removed. This cannot be undone.",
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const mediaPaths: string[] = activeChannel.avatar_path ? [activeChannel.avatar_path] : [];
      // Read every broadcast page before deleting the channel so its media can be cleaned up too.
      for (let start = 0; ; start += 1000) {
        const { data, error } = await pendingChannelSchemaClient
          .from("channel_posts")
          .select("media_path")
          .eq("channel_id", activeChannel.id)
          .range(start, start + 999);
        if (error) throw error;
        for (const post of data ?? []) {
          if (post.media_path) mediaPaths.push(post.media_path);
        }
        if (!data || data.length < 1000) break;
      }
      const { error: deleteError } = await pendingChannelSchemaClient
        .from("channels")
        .delete()
        .eq("id", activeChannel.id)
        .eq("owner_id", userId);
      if (deleteError) throw deleteError;
      setActiveChannelId(null);
      setShowEditChannel(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["public-channels"] }),
        queryClient.invalidateQueries({ queryKey: ["channel-follows"] }),
        queryClient.invalidateQueries({ queryKey: ["channel-posts", activeChannel.id] }),
        queryClient.invalidateQueries({ queryKey: ["channel-comments", activeChannel.id] }),
      ]);
      if (mediaPaths.length) {
        const { error: cleanupError } = await supabase.storage.from("media").remove(mediaPaths);
        if (cleanupError) {
          toast.error("Channel deleted, but some stored media could not be cleaned up.");
          return;
        }
      }
      toast.success("Channel and its content deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this channel.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleFollow(channel: Channel) {
    const existing = follows.data?.some(
      (follow) => follow.channel_id === channel.id && follow.follower_id === userId,
    );
    const result = existing
      ? await pendingChannelSchemaClient
          .from("channel_follows")
          .delete()
          .eq("channel_id", channel.id)
          .eq("follower_id", userId)
      : await pendingChannelSchemaClient
          .from("channel_follows")
          .insert({ channel_id: channel.id, follower_id: userId });
    if (result.error) {
      toast.error(result.error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["channel-follows"] });
    toast.success(existing ? "You unfollowed the channel." : "You are now following the channel.");
  }

  async function publishBroadcast(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = broadcast.trim();
    const media = broadcastMedia;
    if (!activeChannel || activeChannel.owner_id !== userId || (!body && !media) || busy) return;
    setBusy(true);
    let uploadedPath: string | null = null;
    try {
      if (media) {
        const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(media.type);
        if (!allowed && !media.type.startsWith("audio/")) {
          throw new Error("Choose a JPG, PNG, WebP, GIF photo or audio recording.");
        }
        if (media.size > 20 * 1024 * 1024) throw new Error("Media must be 20 MB or smaller.");
        const extension =
          media.name
            .split(".")
            .pop()
            ?.replace(/[^a-zA-Z0-9]/g, "")
            .slice(0, 8) || (media.type.startsWith("audio/") ? "webm" : "jpg");
        uploadedPath = `${userId}/channels/${activeChannel.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("media")
          .upload(uploadedPath, media, {
            contentType: media.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;
      }
      const { error } = await pendingChannelSchemaClient.from("channel_posts").insert({
        channel_id: activeChannel.id,
        author_id: userId,
        body,
        media_path: uploadedPath,
        media_type: media?.type.startsWith("audio/") ? "audio" : media ? "image" : null,
      });
      if (error) throw error;
      setBroadcast("");
      setBroadcastMedia(null);
      if (broadcastInput.current) broadcastInput.current.value = "";
      await queryClient.invalidateQueries({ queryKey: ["channel-posts", activeChannel.id] });
      toast.success("Broadcast published.");
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("media").remove([uploadedPath]);
      toast.error(error instanceof Error ? error.message : "Could not publish broadcast.");
    } finally {
      setBusy(false);
    }
  }

  async function startBroadcastRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      const instance = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      recorder.current = instance;
      const chunks: BlobPart[] = [];
      instance.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      instance.onstop = () => {
        const type = instance.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type });
        if (blob.size > 20 * 1024 * 1024) {
          toast.error("Voice broadcasts must be 20 MB or smaller.");
        } else {
          const extension = type.includes("mp4") ? "m4a" : "webm";
          setBroadcastMedia(new File([blob], `channel-voice-${Date.now()}.${extension}`, { type }));
          setBroadcast("");
        }
        stream.getTracks().forEach((track) => track.stop());
        recordingStream.current = null;
        setRecording(false);
        if (recordingTimer.current) clearInterval(recordingTimer.current);
        recordingTimer.current = null;
      };
      instance.start();
      setRecordingSeconds(0);
      setRecording(true);
      recordingTimer.current = setInterval(() => setRecordingSeconds((value) => value + 1), 1000);
    } catch {
      toast.error("Allow microphone access to record a voice broadcast.");
    }
  }

  function stopBroadcastRecording() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  useEffect(
    () => () => {
      if (recordingTimer.current) clearInterval(recordingTimer.current);
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      recordingStream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  async function deleteBroadcast(post: ChannelPost) {
    if (!activeChannel || activeChannel.owner_id !== userId) return;
    if (!window.confirm("Delete this channel broadcast?")) return;
    const { error } = await pendingChannelSchemaClient
      .from("channel_posts")
      .delete()
      .eq("id", post.id)
      .eq("channel_id", activeChannel.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (post.media_path) {
      const { error: mediaError } = await supabase.storage.from("media").remove([post.media_path]);
      if (mediaError) toast.error("Broadcast deleted, but its media cleanup needs attention.");
    }
    await queryClient.invalidateQueries({ queryKey: ["channel-posts", activeChannel.id] });
    toast.success("Broadcast deleted.");
  }

  async function deleteComment(comment: ChannelComment) {
    if (busy || (comment.user_id !== userId && activeChannel?.owner_id !== userId)) return;
    const confirmed = window.confirm("Delete this channel comment?");
    if (!confirmed) return;
    setBusy(true);
    const { error } = await pendingChannelSchemaClient
      .from("channel_post_comments")
      .delete()
      .eq("id", comment.id)
      .eq("channel_id", comment.channel_id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({
      queryKey: ["channel-comments", comment.channel_id],
    });
    toast.success("Comment deleted.");
  }

  async function publishComment(event: React.FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const body = (commentDrafts[postId] ?? "").trim();
    if (!activeChannel || !body || busy) return;
    setBusy(true);
    const { error } = await pendingChannelSchemaClient
      .from("channel_post_comments")
      .insert({ post_id: postId, channel_id: activeChannel.id, user_id: userId, body });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setCommentDrafts((current) => ({ ...current, [postId]: "" }));
    await queryClient.invalidateQueries({ queryKey: ["channel-comments", activeChannel.id] });
    toast.success("Comment added.");
  }

  if (channels.isLoading || follows.isLoading)
    return <LoadingFeedback retry={() => void channels.refetch()} />;
  if (channels.isError || follows.isError || !channels.data || !follows.data)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>Public channels couldn’t load.</p>
        <Button variant="outline" onClick={() => void channels.refetch()}>
          Try again
        </Button>
      </div>
    );

  if (activeChannel) {
    const channelPosts = posts.data ?? [];
    const channelComments = comments.data ?? [];
    const profiles = commenterProfiles.data ?? [];
    const followerCount = follows.data.filter(
      (follow) => follow.channel_id === activeChannel.id,
    ).length;
    const canComment = activeChannel.owner_id === userId || isFollowing;
    return (
      <div className="space-y-4 px-3 py-4 md:px-0 pb-[calc(64px+env(safe-area-inset-bottom))]">
        <ChatsHubNav title="PUBLIC CHANNELS" icon={Radio} />
        <Button variant="ghost" size="sm" onClick={() => setActiveChannelId(null)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> All channels
        </Button>
        <section className="rounded-2xl border-2 border-ink bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="relative h-14 w-14 shrink-0">
              {activeChannel.avatar_url ? (
                <img
                  src={activeChannel.avatar_url}
                  alt={activeChannel.name + " channel"}
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-xl font-extrabold text-primary-foreground">
                  {activeChannel.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              {activeChannel.owner_id === userId && (
                <>
                  <input
                    ref={channelAvatarInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      void updateChannelAvatar(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full"
                    aria-label="Change channel photo"
                    disabled={busy}
                    onClick={() => channelAvatarInput.current?.click()}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="break-words text-xl font-extrabold">{activeChannel.name}</h1>
              <p className="text-sm text-muted-foreground">
                @{activeChannel.handle} · Public channel
              </p>
            </div>
          </div>
          {activeChannel.about && (
            <p className="mt-3 whitespace-pre-wrap text-sm">{activeChannel.about}</p>
          )}
          <div className="mt-3 flex gap-5 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              {followerCount} followers
            </span>
            <span>{channelPosts.length} broadcasts</span>
          </div>
          {activeChannel.owner_id === userId ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <p className="mr-auto text-xs font-semibold text-primary">You own this channel</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => openChannelEditor(activeChannel)}
              >
                <Pencil className="mr-1 h-4 w-4" /> Edit channel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => void deleteChannel()}
              >
                <Trash2 className="mr-1 h-4 w-4" /> Delete
              </Button>
            </div>
          ) : (
            <Button
              className="mt-3"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={() => void toggleFollow(activeChannel)}
            >
              {isFollowing ? "Following" : "Follow channel"}
            </Button>
          )}
        </section>

        {activeChannel.owner_id === userId && showEditChannel && (
          <form
            onSubmit={saveChannelEdits}
            className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
          >
            <h2 className="font-bold">Edit channel details</h2>
            <label className="block space-y-1 text-sm">
              <span>Channel handle</span>
              <input
                value={editChannelHandle}
                onChange={(event) =>
                  setEditChannelHandle(
                    event.target.value.toLowerCase().replace(/^@/, "").slice(0, 20),
                  )
                }
                maxLength={20}
                autoCapitalize="none"
                className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
                required
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>Channel name</span>
              <input
                value={editChannelName}
                onChange={(event) => setEditChannelName(event.target.value.slice(0, 40))}
                maxLength={40}
                className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
                required
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>About</span>
              <textarea
                value={editChannelAbout}
                onChange={(event) => setEditChannelAbout(event.target.value.slice(0, 160))}
                rows={2}
                maxLength={160}
                className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setShowEditChannel(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        )}

        {activeChannel.owner_id === userId && (
          <form
            onSubmit={publishBroadcast}
            className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
          >
            <h2 className="font-bold">Broadcast to your followers</h2>
            <textarea
              value={broadcast}
              onChange={(event) => setBroadcast(event.target.value.slice(0, 2000))}
              rows={3}
              maxLength={2000}
              placeholder="Write a broadcast…"
              className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={broadcastInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) => setBroadcastMedia(event.target.files?.[0] ?? null)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy || recording}
                  onClick={() => broadcastInput.current?.click()}
                >
                  <ImagePlus className="mr-1 h-4 w-4" /> Photo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    recording ? stopBroadcastRecording() : void startBroadcastRecording()
                  }
                >
                  {recording ? (
                    <Square className="mr-1 h-4 w-4" />
                  ) : (
                    <Mic className="mr-1 h-4 w-4" />
                  )}
                  {recording ? `Stop ${recordingSeconds}s` : "Voice"}
                </Button>
                {broadcastMedia && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove selected media"
                    onClick={() => {
                      setBroadcastMedia(null);
                      if (broadcastInput.current) broadcastInput.current.value = "";
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <Button
                type="submit"
                disabled={busy || recording || (!broadcast.trim() && !broadcastMedia)}
              >
                <Send className="mr-2 h-4 w-4" /> {busy ? "Publishing…" : "Publish"}
              </Button>
            </div>
            {broadcastMedia && (
              <p className="text-xs text-muted-foreground">Attached: {broadcastMedia.name}</p>
            )}
          </form>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-bold">Channel broadcasts</h2>
          {posts.isLoading && <div className="h-20 animate-pulse rounded-xl bg-muted" />}
          {posts.isError && (
            <Button variant="outline" onClick={() => void posts.refetch()}>
              Retry broadcasts
            </Button>
          )}
          {!posts.isLoading && channelPosts.length === 0 && (
            <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
              No broadcasts yet.
            </p>
          )}
          {channelPosts.map((post) => {
            const postComments = channelComments.filter((comment) => comment.post_id === post.id);
            return (
              <article
                key={post.id}
                className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold">@{activeChannel.handle}</span>
                  <div className="flex items-center gap-2">
                    <time className="text-xs text-muted-foreground">
                      {new Date(post.created_at).toLocaleString()}
                    </time>
                    {activeChannel.owner_id === userId && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Delete broadcast"
                        onClick={() => void deleteBroadcast(post)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                {post.body && (
                  <p className="whitespace-pre-wrap break-words text-sm">{post.body}</p>
                )}
                {post.media_url && post.media_type === "image" && (
                  <img
                    src={post.media_url}
                    alt="Channel broadcast"
                    className="max-h-[560px] w-full rounded-xl object-contain"
                  />
                )}
                {post.media_url && post.media_type === "audio" && (
                  <audio controls preload="metadata" src={post.media_url} className="w-full" />
                )}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MessageCircle className="h-4 w-4" /> {postComments.length} comments
                </div>
                {postComments.map((comment) => {
                  const profile = profiles.find((item) => item.id === comment.user_id);
                  return (
                    <div
                      key={comment.id}
                      className="flex items-start gap-2 border-t border-border pt-2 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold">@{profile?.username ?? "member"}</span>
                        <span className="ml-2 whitespace-pre-wrap break-words">{comment.body}</span>
                      </div>
                      {(comment.user_id === userId || activeChannel.owner_id === userId) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          aria-label="Delete comment"
                          disabled={busy}
                          onClick={() => void deleteComment(comment)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  );
                })}
                {canComment ? (
                  <form
                    onSubmit={(event) => void publishComment(event, post.id)}
                    className="flex gap-2"
                  >
                    <input
                      value={commentDrafts[post.id] ?? ""}
                      onChange={(event) =>
                        setCommentDrafts((current) => ({
                          ...current,
                          [post.id]: event.target.value.slice(0, 1000),
                        }))
                      }
                      maxLength={1000}
                      placeholder="Comment on this broadcast…"
                      className="min-w-0 flex-1 rounded-xl border-2 border-ink bg-background px-3 py-2 text-sm"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={busy || !(commentDrafts[post.id] ?? "").trim()}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                ) : (
                  <p className="text-xs text-muted-foreground">Follow this channel to comment.</p>
                )}
              </article>
            );
          })}
        </section>
        {comments.isError && (
          <p role="alert" className="text-sm text-destructive">
            Channel comments couldn’t load.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 px-3 py-4 md:px-0">
      <ChatsHubNav />
      <header className="flex items-center gap-3">
        <Radio className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-extrabold">Public Channels</h1>
          <p className="text-sm text-muted-foreground">Follow public broadcasts and updates.</p>
        </div>
      </header>
      <div className="flex items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search channels"
          aria-label="Search channels"
          className="min-w-0 flex-1 rounded-xl border-2 border-ink bg-background px-3 py-2"
        />
        <Button size="sm" onClick={() => setShowCreate((value) => !value)}>
          <Plus className="mr-1 h-4 w-4" /> Create
        </Button>
      </div>
      {showCreate && (
        <form
          onSubmit={createChannel}
          className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
        >
          <h2 className="font-bold">Create a public channel</h2>
          <label className="block space-y-1 text-sm">
            <span>Channel handle</span>
            <input
              value={channelHandle}
              onChange={(event) =>
                setChannelHandle(event.target.value.toLowerCase().replace(/^@/, "").slice(0, 20))
              }
              maxLength={20}
              autoCapitalize="none"
              placeholder="daily_news"
              className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
              required
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>Channel name</span>
            <input
              value={channelName}
              onChange={(event) => setChannelName(event.target.value.slice(0, 40))}
              maxLength={40}
              placeholder="Name"
              className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
              required
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>About (optional)</span>
            <textarea
              value={channelAbout}
              onChange={(event) => setChannelAbout(event.target.value.slice(0, 160))}
              rows={2}
              maxLength={160}
              placeholder="What is this channel about?"
              className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Creating…" : "Create channel"}
            </Button>
          </div>
        </form>
      )}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Discover channels</h2>
          <span className="text-xs text-muted-foreground">{visibleChannels.length} channels</span>
        </div>
        {visibleChannels.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
            No channels match your search. Create the first one.
          </p>
        )}
        {visibleChannels.map((channel) => {
          const followerCount = follows.data.filter(
            (follow) => follow.channel_id === channel.id,
          ).length;
          const following = follows.data.some(
            (follow) => follow.channel_id === channel.id && follow.follower_id === userId,
          );
          return (
            <article
              key={channel.id}
              className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-card p-3"
            >
              <button
                type="button"
                onClick={() => setActiveChannelId(channel.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                {channel.avatar_url ? (
                  <img
                    src={channel.avatar_url}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    {channel.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-bold">{channel.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    @{channel.handle} · {followerCount} followers
                  </span>
                  {channel.about && (
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                      {channel.about}
                    </span>
                  )}
                </span>
              </button>
              {channel.owner_id === userId ? (
                <span className="text-xs font-bold text-primary">Yours</span>
              ) : (
                <Button
                  size="sm"
                  variant={following ? "outline" : "default"}
                  onClick={() => void toggleFollow(channel)}
                >
                  {following ? "Following" : "Follow"}
                </Button>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
