import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Send, Users } from "lucide-react";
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
  const [sending, setSending] = useState(false);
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
          .order("created_at", { ascending: false })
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
    <div className="space-y-4 px-4 py-4 md:px-0">
      <Link
        to="/communities"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        All communities
      </Link>
      <header className="rounded-2xl border-2 border-ink bg-card p-4">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-extrabold">{data.community.name}</h1>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
          {data.community.description}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{data.community.visibility} community</p>
      </header>
      {canPost ? (
        <form onSubmit={publish} className="space-y-2 rounded-2xl border-2 border-ink bg-card p-3">
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value.slice(0, 2000))}
            maxLength={2000}
            rows={3}
            required
            placeholder="Share something with the community…"
            className="w-full rounded-xl border-2 border-ink bg-background p-3"
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={!body.trim() || sending}>
              <Send className="mr-2 h-4 w-4" />
              {sending ? "Posting…" : "Post"}
            </Button>
          </div>
        </form>
      ) : (
        <p className="rounded-xl bg-accent p-3 text-sm text-muted-foreground">
          {data.membership?.status === "pending"
            ? "Your membership request is waiting for approval."
            : "Join this community to take part in discussions."}
        </p>
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Discussions ({data.posts.length})</h2>
        {data.posts.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
            No discussions yet. Start the conversation.
          </p>
        )}
        {data.posts.map((post) => (
          <article key={post.id} className="space-y-2 rounded-2xl border-2 border-ink bg-card p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-bold text-foreground">
                @{post.profiles?.username ?? "member"}
              </span>
              <span>{timeAgo(post.created_at)}</span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm">{post.body}</p>
            {(post.user_id === userId || canModerate) && (
              <div className="flex justify-end">
                <button
                  onClick={() => void remove(post.id)}
                  className="text-xs font-semibold text-destructive"
                >
                  Delete
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
