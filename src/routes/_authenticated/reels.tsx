import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useBlockedIds, useMutedIds } from "@/lib/atgram";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/reels")({
  head: () => ({ meta: [{ title: "Reels — ATFUN" }, { name: "description", content: "Watch short videos from the ATFUN community." }] }),
  component: ReelsPage,
});

function ReelsPage() {
  const { userId } = Route.useRouteContext();
  const [filter, setFilter] = useState<"for-you" | "following" | "popular" | "latest">("for-you");
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["posts", "reels", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as PostRow[];
    },
  });
  const follows = useQuery({
    queryKey: ["reels-follows", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("follows").select("following_id").eq("follower_id", userId);
      if (error) throw error;
      return new Set((data ?? []).map((row) => row.following_id));
    },
  });
  const { data: blocked, isLoading: blocksLoading, isError: blocksError, refetch: retryBlocks } = useBlockedIds(userId);
  const { data: muted, isLoading: mutesLoading, isError: mutesError, refetch: retryMutes } = useMutedIds(userId);
  const videos = (data ?? []).filter((post) => post.post_type !== "text" && /\.(mp4|webm|mov)(?:[?#].*)?$/i.test(post.image_url ?? "") && !blocked?.has(post.user_id) && !muted?.has(post.user_id));
  const filtered = videos.filter((post) => {
    if (filter === "following" && !follows.data?.has(post.user_id)) return false;
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      return (post.profiles?.username ?? "").toLowerCase().includes(term) || (post.caption ?? "").toLowerCase().includes(term);
    }
    return true;
  });
  const ordered = filter === "popular" ? [...filtered].sort((a, b) => b.likes.length - a.likes.length || b.created_at.localeCompare(a.created_at)) : [...filtered].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const retry = () => { void refetch(); void retryBlocks(); void retryMutes(); void follows.refetch(); };
  if (isError || blocksError || mutesError || follows.isError) return <div role="alert" className="space-y-3 py-10 text-center"><p>Reels couldn’t load.</p><Button variant="outline" onClick={retry}>Try again</Button></div>;
  if (isLoading || blocksLoading || mutesLoading || follows.isLoading) return <LoadingFeedback retry={retry} />;
  return <div className="space-y-4">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Reels</h1><Link to="/new"><Button variant="popOutline" size="sm">Create video</Button></Link></div>
    <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Reels feed">
      {(["for-you", "following", "popular", "latest"] as const).map((value) => <Button key={value} size="sm" variant={filter === value ? "pop" : "outline"} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === "for-you" ? "For You" : value[0].toUpperCase() + value.slice(1)}</Button>)}
    </div>
    <label className="flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-3"><Search className="h-4 w-4 shrink-0 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search creators or captions" aria-label="Search Reels" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" /></label>
    {ordered.length === 0 ? <div className="rounded-3xl border-2 border-ink bg-card p-8 text-center"><h2 className="text-xl font-extrabold">{filter === "following" ? "No Reels from people you follow" : "No matching Reels"}</h2><p className="mt-2 text-sm text-muted-foreground">{filter === "following" ? "Follow creators to see their videos here." : "Share a video or try another search."}</p><Button asChild variant="pop" className="mt-4"><Link to={filter === "following" ? "/explore" : "/new"}>{filter === "following" ? "Explore creators" : "Create a video"}</Link></Button></div> : (
      <div className="h-[calc(100dvh-15rem)] snap-y snap-mandatory space-y-4 overflow-y-auto overscroll-contain">
        {ordered.map((post) => <section key={post.id} className="min-h-full snap-start"><PostCard post={post} meId={userId} immersive /></section>)}
      </div>
    )}
  </div>;
}
