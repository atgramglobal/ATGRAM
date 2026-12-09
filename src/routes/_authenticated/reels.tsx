import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/reels")({
  head: () => ({ meta: [{ title: "Reels — ATFUN" }, { name: "description", content: "Discover photo, video and text posts from the ATFUN community." }] }),
  component: ReelsPage,
});

function ReelsPage() {
  const { userId } = Route.useRouteContext();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["posts", "reels", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as PostRow[];
    },
  });
  const { data: blocked, isLoading: blocksLoading, isError: blocksError, refetch: retryBlocks } = useBlockedIds(userId);
  const { data: muted, isLoading: mutesLoading, isError: mutesError, refetch: retryMutes } = useMutedIds(userId);
  const reelsPosts = (data ?? []).filter((post) => !blocked?.has(post.user_id) && !muted?.has(post.user_id));
  const ordered = [...reelsPosts].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const retry = () => { void refetch(); void retryBlocks(); void retryMutes(); };
  if (isError || blocksError || mutesError) return <div role="alert" className="space-y-3 py-10 text-center"><p>Reels couldn’t load.</p><Button variant="outline" onClick={retry}>Try again</Button></div>;
  if (isLoading || blocksLoading || mutesLoading) return <LoadingFeedback retry={retry} />;
  return <div className="h-full min-h-0 w-full overflow-hidden bg-black text-white">
    {ordered.length === 0 ? <div className="flex h-full items-center justify-center p-8 text-center"><div><h2 className="text-xl font-extrabold">No Reels yet</h2><p className="mt-2 text-sm text-white/70">Share a photo, video or text post to start the Reels feed.</p><Button asChild variant="pop" className="mt-4"><Link to="/new">Create a post</Link></Button></div></div> : (
      <div className="h-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none]">
        {ordered.map((post) => <section key={post.id} className="h-full min-h-full snap-start snap-always overflow-y-auto overscroll-y-contain"><PostCard post={post} meId={userId} immersive /></section>)}
      </div>
    )}
  </div>;
}
