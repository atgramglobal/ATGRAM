import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useBlockedIds, useMutedIds } from "@/lib/atgram";
import { supabase } from "@/integrations/supabase/client";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({ meta: [{ title: "Home — ATGRAM" }, { name: "description", content: "Your ATGRAM feed." }] }),
  component: Feed,
});

function Feed() {
  const { userId } = Route.useRouteContext();
  const { data, isLoading } = useQuery({
    queryKey: ["posts", "feed", userId],
    queryFn: async () => {
      const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", userId);
      const ids = [userId, ...(f ?? []).map((r) => r.following_id)];
      const following = await supabase.from("posts").select(POST_SELECT).in("user_id", ids).order("created_at", { ascending: false }).limit(50);
      if (following.error) throw following.error;
      if (following.data.length > 0) return { posts: following.data as unknown as PostRow[], discover: false };
      const all = await supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(50);
      return { posts: (all.data ?? []) as unknown as PostRow[], discover: true };
    },
  });

  const { data: blocked } = useBlockedIds(userId);
  const { data: muted } = useMutedIds(userId);
  const posts = (data?.posts ?? []).filter((p) => !blocked?.has(p.user_id) && !muted?.has(p.user_id));

  if (isLoading) return <div className="aspect-square animate-pulse rounded-3xl bg-muted" />;

  return (
    <div className="space-y-6">
      {data?.discover && posts.length > 0 && (
        <p className="rounded-2xl border-2 border-ink bg-sun px-4 py-3 text-sm font-semibold">
          Follow people to fill your feed — here's what's new on ATGRAM.
        </p>
      )}
      {data && posts.length === 0 && (
        <div className="rounded-3xl border-2 border-ink bg-card p-8 text-center shadow-pop">
          <h2 className="text-2xl font-extrabold">Nothing here yet</h2>
          <p className="mt-2 text-muted-foreground">Be the first to share a photo!</p>
          <Button asChild variant="pop" className="mt-5"><Link to="/new">Create a post</Link></Button>
        </div>
      )}
      {posts.map((p) => <PostCard key={p.id} post={p} meId={userId} />)}
    </div>
  );
}
