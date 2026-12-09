import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/saved")({
  head: () => ({
    meta: [
      { title: "Saved posts — ATFUN" },
      { name: "description", content: "Posts you saved on ATFUN." },
    ],
  }),
  component: SavedPosts,
});

function SavedPosts() {
  const { userId } = Route.useRouteContext();
  const { data: blocked, isLoading: blocksLoading } = useBlockedIds(userId);
  const { data: muted, isLoading: mutesLoading } = useMutedIds(userId);
  const {
    data: posts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["saved-posts", userId],
    queryFn: async () => {
      const { data: saved, error: savedError } = await supabase
        .from("saved_posts")
        .select("post_id, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (savedError) throw savedError;
      const ids = (saved ?? []).map((row) => row.post_id);
      if (!ids.length) return [] as PostRow[];
      const { data, error } = await supabase.from("posts").select(POST_SELECT).in("id", ids);
      if (error) throw error;
      const byId = new Map(((data ?? []) as unknown as PostRow[]).map((post) => [post.id, post]));
      return ids.map((id) => byId.get(id)).filter((post): post is PostRow => !!post);
    },
  });
  const visible = posts.filter((post) => !blocked?.has(post.user_id) && !muted?.has(post.user_id));

  if (isError)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>Your saved posts couldn’t load.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  if (isLoading || blocksLoading || mutesLoading)
    return (
      <LoadingFeedback
        retry={() => {
          void refetch();
        }}
      />
    );

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3 px-4 py-4 md:px-0">
        <Bookmark className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-extrabold">Saved posts</h1>
          <p className="text-sm text-muted-foreground">Only you can see the posts you save.</p>
        </div>
      </header>
      {visible.length ? (
        visible.map((post) => <PostCard key={post.id} post={post} meId={userId} />)
      ) : (
        <div className="mx-4 rounded-2xl border-2 border-ink bg-card p-8 text-center md:mx-0">
          <Bookmark className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-3 text-xl font-bold">No saved posts yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap the bookmark icon on a post to keep it here.
          </p>
        </div>
      )}
    </div>
  );
}
