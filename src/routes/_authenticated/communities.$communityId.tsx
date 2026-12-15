import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Send,
  Users,
  MoreVertical,
  Copy,
  Trash2,
  Pencil,
  Forward,
  Reply,
  Heart,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { timeAgo } from "@/lib/atfun";

type GroupPost = {
  id: string;
  community_id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles: { username: string } | null;
};
type Community = {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  created_at: string;
};
type CommunityMembership = { role: string; status: "active" | "pending" };
const pendingCommunitySchemaClient = supabase as any;

export const Route = createFileRoute("/_authenticated/communities/$communityId")({
  head: () => ({
    meta: [
      { title: "Community — ATFUN" },
      { name: "description", content: "Community discussions on ATFUN." },
      { property: "og:title", content: "Community — ATFUN" },
      { property: "og:description", content: "Community discussions on ATFUN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CommunityPage,
});

function CommunityPage() {
  const { communityId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [openMessageMenuId, setOpenMessageMenuId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<GroupPost | null>(null);
  const [replyToPost, setReplyToPost] = useState<GroupPost | null>(null);
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const typingChannel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftLoaded = useRef(false);
  const latestPostRef = useRef<HTMLDivElement>(null);
  const { data, isLoading, isError, refetch } = useQuery<{
    community: Community | null;
    membership: CommunityMembership | null;
    posts: GroupPost[];
  }>({
    queryKey: ["community-detail", communityId, userId],
    queryFn: async () => {
      const [community, membership, posts] = await Promise.all([
        pendingCommunitySchemaClient
          .from("communities")
          .select("*")
          .eq("id", communityId)
          .maybeSingle(),
        pendingCommunitySchemaClient
          .from("community_members")
          .select("role,status")
          .eq("community_id", communityId)
          .eq("user_id", userId)
          .maybeSingle(),
        pendingCommunitySchemaClient
          .from("community_posts")
          .select("*, profiles!community_posts_user_id_fkey(username)")
          .eq("community_id", communityId)
          .order("created_at", { ascending: true })
          .limit(100),
      ]);
      if (community.error) throw community.error;
      if (membership.error) throw membership.error;
      if (posts.error) throw posts.error;
      return {
        community: (community.data ?? null) as Community | null,
        membership: (membership.data ?? null) as CommunityMembership | null,
        posts: (posts.data ?? []) as GroupPost[],
      };
    },
  });

  const reactions = useQuery<any[]>({
    queryKey: ["community-post-reactions", communityId],
    queryFn: async () => {
      const { data, error } = await pendingCommunitySchemaClient
        .from("community_post_reactions")
        .select("id,post_id,user_id,emoji")
        .eq("community_id", communityId);
      if (error) throw error;
      return data ?? [];
    },
    enabled: Boolean(data?.community),
  });

  useEffect(() => {
    const channel = supabase.channel("community-typing-" + communityId, {
      config: { broadcast: { self: false } },
    });
    typingChannel.current = channel;
    channel
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload?.userId === userId) return;
        setOtherTyping(Boolean(payload?.isTyping));
        if (typingTimer.current) clearTimeout(typingTimer.current);
        if (payload?.isTyping) {
          typingTimer.current = setTimeout(() => setOtherTyping(false), 2500);
        }
      })
      .subscribe();
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      typingChannel.current = null;
      void supabase.removeChannel(channel);
    };
  }, [communityId, userId]);

  function updateBody(value: string) {
    setBody(value);
    const channel = typingChannel.current;
    if (channel)
      void channel.send({
        type: "broadcast",
        event: "typing",
        payload: { userId, isTyping: Boolean(value.trim()) },
      });
    if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
    if (value.trim())
      typingStopTimer.current = setTimeout(() => {
        if (typingChannel.current)
          void typingChannel.current.send({
            type: "broadcast",
            event: "typing",
            payload: { userId, isTyping: false },
          });
      }, 1800);
  }

  useEffect(() => {
    const draftKey = "atfun-community-draft:" + userId + ":" + communityId;
    draftLoaded.current = false;
    const saved = window.localStorage.getItem(draftKey);
    if (saved) setBody((current) => current || saved);
    draftLoaded.current = true;
  }, [communityId, userId]);

  useEffect(() => {
    if (!draftLoaded.current) return;
    const draftKey = "atfun-community-draft:" + userId + ":" + communityId;
    if (body.trim() && !editingPost && !replyToPost) {
      window.localStorage.setItem(draftKey, body);
    } else if (!body.trim()) {
      window.localStorage.removeItem(draftKey);
    }
  }, [body, communityId, userId, editingPost, replyToPost]);

  useEffect(() => {
    const channel = supabase
      .channel("community-live-posts-" + communityId)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "community_posts",
          filter: "community_id=eq." + communityId,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["community-detail", communityId, userId] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [communityId, qc, userId]);

  useEffect(() => {
    latestPostRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [data?.posts.length]);

  async function publish(event: React.FormEvent) {
    event.preventDefault();
    const clean = body.trim();
    if (!clean || sending) return;
    setSending(true);
    const result = editingPost
      ? await pendingCommunitySchemaClient
          .from("community_posts")
          .update({ body: clean, edited_at: new Date().toISOString() })
          .eq("id", editingPost.id)
          .eq("user_id", userId)
      : await pendingCommunitySchemaClient.from("community_posts").insert({
          community_id: communityId,
          user_id: userId,
          body: clean,
          reply_to_post_id: replyToPost?.id ?? null,
        });
    const { error } = result;
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setBody("");
    window.localStorage.removeItem("atfun-community-draft:" + userId + ":" + communityId);
    setEditingPost(null);
    setReplyToPost(null);
    await qc.invalidateQueries({ queryKey: ["community-detail", communityId] });
    toast.success(
      editingPost ? "Discussion updated" : replyToPost ? "Reply posted" : "Discussion posted",
    );
  }

  async function toggleReaction(postId: string, emoji: string) {
    const existing = (reactions.data ?? []).find(
      (item) => item.post_id === postId && item.user_id === userId && item.emoji === emoji,
    );
    const result = existing
      ? await pendingCommunitySchemaClient
          .from("community_post_reactions")
          .delete()
          .eq("id", existing.id)
      : await pendingCommunitySchemaClient
          .from("community_post_reactions")
          .insert({ post_id: postId, community_id: communityId, user_id: userId, emoji });
    if (result.error) {
      toast.error("Reaction could not be saved.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["community-post-reactions", communityId] });
  }

  async function forwardPost(post: GroupPost) {
    const raw = window.prompt("Enter the ATFUN username to forward this discussion to:");
    if (!raw?.trim()) return;
    const username = raw.trim().replace(/^@/, "");
    const { data: recipient, error: lookupError } = await supabase
      .from("profiles")
      .select("id,username")
      .ilike("username", username)
      .maybeSingle();
    if (lookupError || !recipient) {
      toast.error("That ATFUN username could not be found.");
      return;
    }
    if (recipient.id === userId) {
      toast.error("You cannot forward a discussion to yourself.");
      return;
    }
    const { error } = await supabase.from("messages").insert({
      sender_id: userId,
      recipient_id: recipient.id,
      body: "Forwarded community discussion: " + post.body,
    });
    if (error) {
      toast.error("Discussion could not be forwarded.");
      return;
    }
    toast.success("Discussion forwarded to @" + recipient.username + ".");
  }

  async function remove(postId: string) {
    if (!confirm("Delete this discussion post?")) return;
    const { error } = await pendingCommunitySchemaClient
      .from("community_posts")
      .delete()
      .eq("id", postId);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["community-detail", communityId] });
  }

  if (isLoading) return <LoadingFeedback retry={() => void refetch()} />;
  if (isError || !data)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>Community couldn’t load.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  if (!data.community)
    return (
      <div className="space-y-3 py-10 text-center">
        <p>This community is unavailable or private.</p>
        <Button asChild variant="outline">
          <Link to="/communities">Back to communities</Link>
        </Button>
      </div>
    );

  const canPost = data.membership?.status === "active";
  const canModerate =
    data.membership?.role === "owner" ||
    data.membership?.role === "admin" ||
    data.membership?.role === "moderator";
  return (
    <div className="min-h-[100dvh] bg-background pb-[calc(88px+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-40 flex min-h-16 items-center gap-3 border-b border-border bg-background px-4 py-3 shadow-sm">
        <Link
          to="/public-groups"
          aria-label="Back to public groups"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground"
        >
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Users className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold">{data.community.name}</h1>
          <p className="truncate text-xs text-muted-foreground">
            {data.community.visibility === "public" ? "Public group" : "Private community"}
          </p>
        </div>
      </header>
      <main className="space-y-3 px-4 py-4">
        <p className="mb-4 text-center text-xs text-muted-foreground">
          {data.community.description}
        </p>
        {data.posts.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No discussions yet. Start the conversation.
          </p>
        )}
        {otherTyping && (
          <p className="px-2 text-xs text-muted-foreground" aria-live="polite">
            A member is typing…
          </p>
        )}
        {data.posts.map((post) => {
          const ownPost = post.user_id === userId;
          return (
            <article
              key={post.id}
              className={
                "relative w-fit max-w-[85%] space-y-1 rounded-2xl px-4 py-3 shadow-sm " +
                (ownPost
                  ? "ml-auto rounded-br-md bg-[#075EFF] text-white"
                  : "mr-auto rounded-bl-md border border-border bg-card text-foreground")
              }
            >
              {!ownPost && (
                <p className="text-xs font-bold text-primary">
                  @{post.profiles?.username ?? "member"}
                </p>
              )}
              <p className="whitespace-pre-wrap break-words text-sm">{post.body}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {["👍", "❤️", "😂"].map((emoji) => {
                  const count = (reactions.data ?? []).filter(
                    (item) => item.post_id === post.id && item.emoji === emoji,
                  ).length;
                  const mine = (reactions.data ?? []).some(
                    (item) =>
                      item.post_id === post.id && item.user_id === userId && item.emoji === emoji,
                  );
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => void toggleReaction(post.id, emoji)}
                      className={
                        "rounded-full px-2 py-1 text-xs " +
                        (mine ? "bg-blue-100 text-blue-700" : "bg-muted text-muted-foreground")
                      }
                    >
                      {emoji} {count || ""}
                    </button>
                  );
                })}
              </div>
              <div
                className={
                  "flex items-center justify-end gap-2 text-[10px] " +
                  (ownPost ? "text-white/75" : "text-muted-foreground")
                }
              >
                <span>
                  {post.edited_at ? "Edited · " : ""}
                  {timeAgo(post.created_at)}
                </span>
              </div>
              <div className="absolute -right-9 top-1 z-20">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMessageMenuId(openMessageMenuId === post.id ? null : post.id)
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  aria-label="Message actions"
                  aria-expanded={openMessageMenuId === post.id}
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
                {openMessageMenuId === post.id && (
                  <div className="absolute right-0 top-9 min-w-36 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 text-sm text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(post.body);
                        setOpenMessageMenuId(null);
                        toast.success("Message copied.");
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Copy className="h-4 w-4" /> Copy
                    </button>
                    {(ownPost || canModerate) && (
                      <button
                        type="button"
                        onClick={() => {
                          void remove(post.id);
                          setOpenMessageMenuId(null);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </button>
                    )}
                    {ownPost && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPost(post);
                          setReplyToPost(null);
                          setBody(post.body);
                          setOpenMessageMenuId(null);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void forwardPost(post);
                        setOpenMessageMenuId(null);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Forward className="h-4 w-4" /> Forward
                    </button>
                    {canPost && (
                      <div className="border-t border-slate-200 px-3 py-2 dark:border-slate-700">
                        <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          React
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          {["👍", "❤️", "😂", "😮"].map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                void toggleReaction(post.id, emoji);
                                setOpenMessageMenuId(null);
                              }}
                              aria-label={"React with " + emoji}
                              className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {canPost && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyToPost(post);
                          setEditingPost(null);
                          setBody("");
                          setOpenMessageMenuId(null);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Reply className="h-4 w-4" /> Reply
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
        <div ref={latestPostRef} />
      </main>
      {canPost ? (
        <form
          onSubmit={publish}
          className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background px-3 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
        >
          <div className="mx-auto max-w-3xl space-y-2">
            {(editingPost || replyToPost) && (
              <div className="flex items-center justify-between rounded-lg bg-primary/10 px-3 py-2 text-xs">
                <span>
                  {editingPost
                    ? "Editing your discussion"
                    : "Replying to: " + (replyToPost?.body ?? "").slice(0, 90)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(null);
                    setReplyToPost(null);
                    setBody("");
                  }}
                  aria-label="Cancel edit or reply"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea
                value={body}
                onChange={(event) => updateBody(event.target.value.slice(0, 2000))}
                maxLength={2000}
                rows={1}
                required
                placeholder={
                  editingPost
                    ? "Edit your discussion…"
                    : replyToPost
                      ? "Write a reply…"
                      : "Message the group…"
                }
                className="max-h-28 min-h-12 flex-1 resize-y rounded-full border border-border bg-card px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <Button
                type="submit"
                size="icon"
                className="h-12 w-12 shrink-0 rounded-full bg-[#075EFF] text-white hover:bg-[#064ed1]"
                disabled={!body.trim() || sending}
                aria-label="Send message"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background p-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-center text-sm text-muted-foreground">
          {data.membership?.status === "pending"
            ? "Your membership request is waiting for approval."
            : "Join this community to take part in discussions."}
        </div>
      )}
    </div>
  );
}
