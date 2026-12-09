import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Search, Music2 } from "lucide-react";
import { toast } from "sonner";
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
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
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
  const ordered = [...reelsPosts].filter((post) => !search.trim() || `${post.profiles?.username ?? ""} ${post.caption ?? ""}`.toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => b.created_at.localeCompare(a.created_at));
  useEffect(() => {
    if (!autoScroll) return;
    const timer = window.setInterval(() => {
      const el = scroller.current;
      if (!el) return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) { setAutoScroll(false); return; }
      el.scrollTo({ top: el.scrollTop + el.clientHeight, behavior: "smooth" });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoScroll, ordered.length]);
  const retry = () => { void refetch(); void retryBlocks(); void retryMutes(); };
  if (isError || blocksError || mutesError) return <div role="alert" className="space-y-3 py-10 text-center"><p>Reels couldn’t load.</p><Button variant="outline" onClick={retry}>Try again</Button></div>;
  if (isLoading || blocksLoading || mutesLoading) return <LoadingFeedback retry={retry} />;
  return <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-black text-white">
    <header className="z-20 flex h-[76px] shrink-0 items-center justify-between gap-1 border-b-2 border-[#1d4776] bg-[#0b2d59] px-2 text-white sm:px-4">
      <button type="button" onClick={() => navigate({ to: "/feed" })} aria-label="Back to Home" className="flex h-10 w-9 shrink-0 items-center justify-center"><ArrowLeft className="h-8 w-8 stroke-[3]" /></button>
      <h1 className="shrink-0 text-lg font-black tracking-wide sm:text-2xl">REELS</h1>
      <button type="button" onClick={() => setSearchOpen((value) => !value)} aria-label="Search Reels" aria-expanded={searchOpen} className="flex h-10 w-9 shrink-0 items-center justify-center"><Search className="h-8 w-8" /></button>
      <button type="button" onClick={() => toast.info("Sound selection will be available when audio tracks are added to ATFUN Reels.")} className="flex h-[58px] shrink-0 items-center justify-center gap-1 rounded-[20px] border-[3px] border-[#e7b600] bg-[#ffca05] px-2 text-sm font-black text-[#171717] shadow-[0_2px_0_#9c7600] sm:px-4"><Music2 className="h-4 w-4" />Sounds</button>
      <button type="button" onClick={() => setAutoScroll((value) => !value)} aria-pressed={autoScroll} className={`h-[52px] shrink-0 rounded-[14px] border-[3px] px-2 text-[10px] font-black leading-tight shadow-[0_2px_0_#092b59] sm:px-3 sm:text-xs ${autoScroll ? "border-[#ffca05] bg-[#ffca05] text-[#10264a]" : "border-[#72a9ff] bg-[#1768df] text-white"}`}>{autoScroll ? "AUTOSCROLL ON" : "AUTOSCROLL OFF"}</button>
    </header>
    {searchOpen && <div className="shrink-0 border-b-2 border-[#1d4776] bg-[#0b2d59] px-3 py-2"><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search creators or captions" className="h-10 w-full rounded-xl border border-white/30 bg-white px-3 text-sm text-[#10213b] outline-none" /></div>}
    {isError || blocksError || mutesError ? <div role="alert" className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center"><p>Reels couldn’t load.</p><Button variant="outline" onClick={retry}>Try again</Button></div> : isLoading || blocksLoading || mutesLoading ? <div className="flex min-h-0 flex-1 items-center justify-center"><LoadingFeedback retry={retry} /></div> : ordered.length === 0 ? <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center"><div><h2 className="text-xl font-extrabold">No Reels yet</h2><p className="mt-2 text-sm text-white/70">Share a photo, video or text post to start the Reels feed.</p><Button asChild variant="pop" className="mt-4"><Link to="/new">Create a post</Link></Button></div></div> : (
      <div ref={scroller} className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none]">
        {ordered.map((post) => <section key={post.id} className="h-full min-h-full snap-start snap-always overflow-hidden"><PostCard post={post} meId={userId} immersive /></section>)}
      </div>
    )}
  </div>;
}
