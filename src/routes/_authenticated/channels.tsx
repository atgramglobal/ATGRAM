import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, MessageCircle, Plus, Radio, Send, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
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
  created_at: string;
};
type ChannelFollow = { channel_id: string; follower_id: string };
type ChannelPost = {
  id: string;
  channel_id: string;
  author_id: string;
  body: string;
  created_at: string;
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

export const Route = createFileRoute("/_authenticated/channels")({
  head: () => ({
    meta: [
      { title: "Public Channels — ATFUN" },
      {
        name: "description",
        content: "Discover public ATFUN channels and follow their broadcasts.",
      },
    ],
  }),
  component: PublicChannels,
});

function PublicChannels() {
  const { userId } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [channelName, setChannelName] = useState("");
  const [channelHandle, setChannelHandle] = useState("");
  const [channelAbout, setChannelAbout] = useState("");
  const [search, setSearch] = useState("");
  const [broadcast, setBroadcast] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const channels = useQuery({
    queryKey: ["public-channels"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("id,owner_id,handle,name,about,created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as Channel[];
    },
  });
  const follows = useQuery({
    queryKey: ["channel-follows"],
    queryFn: async () => {
      const { data, error } = await supabase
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

  const posts = useQuery({
    queryKey: ["channel-posts", activeChannelId],
    enabled: !!activeChannelId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channel_posts")
        .select("id,channel_id,author_id,body,created_at")
        .eq("channel_id", activeChannelId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as ChannelPost[];
    },
  });
  const comments = useQuery({
    queryKey: ["channel-comments", activeChannelId],
    enabled: !!activeChannelId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channel_post_comments")
        .select("id,post_id,channel_id,user_id,body,created_at")
        .eq("channel_id", activeChannelId!)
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
    const { data, error } = await supabase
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

  async function toggleFollow(channel: Channel) {
    const existing = follows.data?.some(
      (follow) => follow.channel_id === channel.id && follow.follower_id === userId,
    );
    const result = existing
      ? await supabase
          .from("channel_follows")
          .delete()
          .eq("channel_id", channel.id)
          .eq("follower_id", userId)
      : await supabase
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
    if (!activeChannel || activeChannel.owner_id !== userId || !body || busy) return;
    setBusy(true);
    const { error } = await supabase
      .from("channel_posts")
      .insert({ channel_id: activeChannel.id, author_id: userId, body });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setBroadcast("");
    await queryClient.invalidateQueries({ queryKey: ["channel-posts", activeChannel.id] });
    toast.success("Broadcast published.");
  }

  async function deleteBroadcast(post: ChannelPost) {
    if (!activeChannel || activeChannel.owner_id !== userId) return;
    if (!window.confirm("Delete this channel broadcast?")) return;
    const { error } = await supabase
      .from("channel_posts")
      .delete()
      .eq("id", post.id)
      .eq("channel_id", activeChannel.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["channel-posts", activeChannel.id] });
    toast.success("Broadcast deleted.");
  }

  async function publishComment(event: React.FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const body = (commentDrafts[postId] ?? "").trim();
    if (!activeChannel || !body || busy) return;
    setBusy(true);
    const { error } = await supabase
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
      <div className="space-y-4 px-3 py-4 md:px-0">
        <ChatsHubNav />
        <Button variant="ghost" size="sm" onClick={() => setActiveChannelId(null)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> All channels
        </Button>
        <section className="rounded-2xl border-2 border-ink bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-extrabold text-primary-foreground">
              {activeChannel.name.slice(0, 1).toUpperCase()}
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
            <p className="mt-3 text-xs font-semibold text-primary">You own this channel</p>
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
              required
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={busy || !broadcast.trim()}>
                <Send className="mr-2 h-4 w-4" /> Publish
              </Button>
            </div>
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
                <p className="whitespace-pre-wrap break-words text-sm">{post.body}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MessageCircle className="h-4 w-4" /> {postComments.length} comments
                </div>
                {postComments.map((comment) => {
                  const profile = profiles.find((item) => item.id === comment.user_id);
                  return (
                    <div key={comment.id} className="border-t border-border pt-2 text-sm">
                      <span className="font-semibold">@{profile?.username ?? "member"}</span>
                      <span className="ml-2 whitespace-pre-wrap break-words">{comment.body}</span>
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
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                  {channel.name.slice(0, 1).toUpperCase()}
                </span>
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
