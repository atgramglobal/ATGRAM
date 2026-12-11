import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, Eye } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Button } from "@/components/ui/button";

const pendingHiddenPostsClient = supabase as any;

export const Route = createFileRoute("/_authenticated/hidden")({
  head: () => ({
    meta: [
      { title: "Hidden posts — ATFUN" },
      { name: "description", content: "Manage posts hidden from your ATFUN feed." },
      { property: "og:title", content: "Hidden posts — ATFUN" },
      {
        property: "og:description",
        content: "Manage posts hidden from your ATFUN feed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HiddenPosts,
});

function HiddenPosts() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: blocked, isLoading: blocksLoading } = useBlockedIds(userId);
  const { data: muted, isLoading: mutesLoading } = useMutedIds(userId);
  const {
    data: posts = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<PostRow[]>({
    queryKey: ["hidden-posts", userId],
    queryFn: async () => {
      const { data: hidden, error: hiddenError } = await pendingHiddenPostsClient
        .from("hidden_posts")
        .select("post_id, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      // The hidden-posts feature was added in migration 0025. Keep the
      // rest of the app usable on projects that have not applied it yet.
      const hiddenTableMissing = hiddenError?.code === "42P01" || hiddenError?.code === "PGRST205";
      if (hiddenError && !hiddenTableMissing) throw hiddenError;
      const hiddenRows = (hidden ?? []) as Array<{ post_id: string }>;
      const ids = hiddenRows.map((row) => row.post_id);
      if (!ids.length) return [] as PostRow[];
      const { data, error } = await supabase.from("posts").select(POST_SELECT).in("id", ids);
      if (error) throw error;
      const postRows = (data ?? []) as unknown as PostRow[];
      const byId = new Map(postRows.map((post) => [post.id, post]));
      return ids.map((id) => byId.get(id)).filter((post): post is PostRow => !!post);
    },
  });

  async function unhide(postId: string) {
    const { error } = await pendingHiddenPostsClient
      .from("hidden_posts")
      .delete()
      .eq("user_id", userId)
      .eq("post_id", postId);
    if (error) {
      toast.error(error.message);
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["hidden-posts", userId] }),
      qc.invalidateQueries({ queryKey: ["posts"] }),
    ]);
    toast.success("Post restored to your feed");
  }

  const visible = posts.filter((post) => !blocked?.has(post.user_id) && !muted?.has(post.user_id));
  if (isError)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>Your hidden posts couldn’t load.</p>
        <Button variant="outline" onClick={() => void refetch()}>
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
        <EyeOff className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-extrabold">Hidden posts</h1>
          <p className="text-sm text-muted-foreground">
            Only you can see this list. Restore any post to show it in your feed again.
          </p>
        </div>
      </header>
      {visible.length ? (
        visible.map((post) => (
          <div key={post.id} className="space-y-2">
            <PostCard post={post} meId={userId} />
            <div className="flex justify-end px-3">
              <Button variant="outline" size="sm" onClick={() => void unhide(post.id)}>
                <Eye className="mr-2 h-4 w-4" />
                Show in feed
              </Button>
            </div>
          </div>
        ))
      ) : (
        <div className="mx-4 rounded-2xl border-2 border-ink bg-card p-8 text-center md:mx-0">
          <EyeOff className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-3 text-xl font-bold">No hidden posts</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Use the hide control on a post to remove it from your feed without deleting it.
          </p>
        </div>
      )}
    </div>
  );
}
