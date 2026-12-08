import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useBlockedIds, useMutedIds } from "@/lib/atgram";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/reels")({
  head: () => ({ meta: [{ title: "Reels — ATFUN" }, { name: "description", content: "Watch short videos from the ATFUN community." }] }),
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
  const videos = (data ?? []).filter((post) => post.post_type !== "text" && /\.(mp4|webm|mov)$/i.test(post.image_url ?? "") && !blocked?.has(post.user_id) && !muted?.has(post.user_id));
  const retry = () => { refetch(); retryBlocks(); retryMutes(); };
  if (isError || blocksError || mutesError) return <div role="alert" className="space-y-3 py-10 text-center"><p>Reels couldn’t load.</p><Button variant="outline" onClick={retry}>Try again</Button></div>;
  if (isLoading || blocksLoading || mutesLoading) return <LoadingFeedback retry={retry} />;
  return <div className="space-y-4">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Reels</h1><Link to="/new"><Button variant="popOutline" size="sm">Create video</Button></Link></div>
    {videos.length === 0 ? <div className="rounded-3xl border-2 border-ink bg-card p-8 text-center"><h2 className="text-xl font-extrabold">No Reels yet</h2><p className="mt-2 text-sm text-muted-foreground">Share a video to start the ATFUN Reels feed.</p><Button asChild variant="pop" className="mt-4"><Link to="/new">Create a video</Link></Button></div> : (
      <div className="h-[calc(100dvh-11rem)] snap-y snap-mandatory space-y-4 overflow-y-auto overscroll-contain">
        {videos.map((post) => <section key={post.id} className="min-h-full snap-start"><PostCard post={post} meId={userId} immersive /></section>)}
      </div>
    )}
  </div>;
}
