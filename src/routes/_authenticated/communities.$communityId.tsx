import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Send, Users, MoreVertical, Copy, Trash2 } from "lucide-react";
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
  const [sending, setSending] = useState(false);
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
    const { error } = await pendingCommunitySchemaClient
      .from("community_posts")
      .insert({ community_id: communityId, user_id: userId, body: clean });
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setBody("");
    await qc.invalidateQueries({ queryKey: ["community-detail", communityId] });
    toast.success("Discussion posted");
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
              <div
                className={
                  "flex items-center justify-end gap-2 text-[10px] " +
                  (ownPost ? "text-white/75" : "text-muted-foreground")
                }
              >
                <span>{timeAgo(post.created_at)}</span>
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
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value.slice(0, 2000))}
              maxLength={2000}
              rows={1}
              required
              placeholder="Message the group…"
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
