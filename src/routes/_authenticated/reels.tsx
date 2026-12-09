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
  head: () => ({
    meta: [
      { title: "Reels — ATFUN" },
      {
        name: "description",
        content: "Discover photo, video and text posts from the ATFUN community.",
      },
    ],
  }),
  component: ReelsPage,
});

function ReelsPage() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const scroller = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(false);
  const [feedMode, setFeedMode] = useState<"for-you" | "following" | "popular" | "latest">(
    "for-you",
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["posts", "reels", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select(POST_SELECT)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as PostRow[];
    },
  });
  const {
    data: followingIds = [],
    isLoading: followingLoading,
    isError: followingError,
    refetch: retryFollowing,
  } = useQuery({
    queryKey: ["reels-following", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", userId);
      if (error) throw error;
      return (data ?? []).map((row) => row.following_id);
    },
  });
  const {
    data: blocked,
    isLoading: blocksLoading,
    isError: blocksError,
    refetch: retryBlocks,
  } = useBlockedIds(userId);
  const {
    data: muted,
    isLoading: mutesLoading,
    isError: mutesError,
    refetch: retryMutes,
  } = useMutedIds(userId);
  const reelsPosts = (data ?? []).filter(
    (post) => !blocked?.has(post.user_id) && !muted?.has(post.user_id),
  );
  const searched = reelsPosts.filter(
    (post) =>
      !search.trim() ||
      `${post.profiles?.username ?? ""} ${post.caption ?? ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const ordered = [...searched]
    .filter(
      (post) =>
        feedMode !== "following" || post.user_id === userId || followingIds.includes(post.user_id),
    )
    .sort((a, b) => {
      if (feedMode === "popular")
        return b.likes.length - a.likes.length || b.created_at.localeCompare(a.created_at);
      if (feedMode === "for-you") {
        const score = (post: PostRow) =>
          post.likes.length * 3 +
          post.comments.reduce((sum, item) => sum + item.count, 0) * 2 +
          Math.max(0, 48 - (Date.now() - new Date(post.created_at).getTime()) / 3_600_000);
        return score(b) - score(a) || b.created_at.localeCompare(a.created_at);
      }
      return b.created_at.localeCompare(a.created_at);
    });
  useEffect(() => {
    if (!autoScroll) return;
    const timer = window.setInterval(() => {
      const el = scroller.current;
      if (!el) return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setAutoScroll(false);
        return;
      }
      el.scrollTo({ top: el.scrollTop + el.clientHeight, behavior: "smooth" });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoScroll, ordered.length]);
  const retry = () => {
    void refetch();
    void retryFollowing();
    void retryBlocks();
    void retryMutes();
  };
  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-black text-white">
      <header className="z-20 flex h-[48px] min-h-[48px] shrink-0 items-center justify-between gap-1 border-b border-[#1d4776] bg-[#0b2d59] px-2 text-white sm:px-3">
        <button
          type="button"
          onClick={() => navigate({ to: "/feed" })}
          aria-label="Back to Home"
          className="flex h-8 w-7 shrink-0 items-center justify-center"
        >
          <ArrowLeft className="h-6 w-6 stroke-[3]" />
        </button>
        <h1 className="shrink-0 text-base font-black tracking-wide sm:text-lg">REELS</h1>
        <button
          type="button"
          onClick={() => setSearchOpen((value) => !value)}
          aria-label="Search Reels"
          aria-expanded={searchOpen}
          className="flex h-8 w-7 shrink-0 items-center justify-center"
        >
          <Search className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={() =>
            toast.info(
              "Sound selection will be available when audio tracks are added to ATFUN Reels.",
            )
          }
          className="flex h-8 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-[#e7b600] bg-[#ffca05] px-2 text-[11px] font-black text-[#171717] shadow-[0_1px_0_#9c7600] sm:px-3"
        >
          <Music2 className="h-3.5 w-3.5" />
          Sounds
        </button>
        <button
          type="button"
          onClick={() => setAutoScroll((value) => !value)}
          aria-pressed={autoScroll}
          className={`h-8 shrink-0 rounded-lg border-2 px-2 text-[9px] font-black leading-tight shadow-[0_1px_0_#092b59] sm:px-2.5 sm:text-[10px] ${autoScroll ? "border-[#ff5b5b] bg-[#e32636] text-white" : "border-[#72a9ff] bg-[#1768df] text-white"}`}
        >
          {autoScroll ? "AUTOSCROLL ON" : "AUTOSCROLL OFF"}
        </button>
      </header>
      {searchOpen && (
        <div className="shrink-0 border-b-2 border-[#1d4776] bg-[#0b2d59] px-3 py-2">
          <input
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search creators or captions"
            className="h-10 w-full rounded-xl border border-white/30 bg-white px-3 text-sm text-[#10213b] outline-none"
          />
        </div>
      )}
      <nav
        aria-label="Reels feed"
        className="z-10 flex shrink-0 items-center justify-around gap-1 border-b border-white/15 bg-[#071b33] px-1 py-1.5"
      >
        {(
          [
            { id: "for-you", label: "For You" },
            { id: "following", label: "Following" },
            { id: "popular", label: "Popular" },
            { id: "latest", label: "Latest" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setFeedMode(tab.id);
              if (scroller.current) scroller.current.scrollTop = 0;
            }}
            aria-pressed={feedMode === tab.id}
            className={`min-w-0 flex-1 rounded-full px-2 py-2 text-[11px] font-extrabold transition-colors ${feedMode === tab.id ? "bg-white text-[#071b33]" : "text-white/75 hover:bg-white/10 hover:text-white"}`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      {isError || followingError || blocksError || mutesError ? (
        <div
          role="alert"
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center"
        >
          <p>Reels couldn’t load.</p>
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : isLoading || followingLoading || blocksLoading || mutesLoading ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <LoadingFeedback retry={retry} />
        </div>
      ) : ordered.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center">
          <div>
            <h2 className="text-xl font-extrabold">No Reels yet</h2>
            <p className="mt-2 text-sm text-white/70">
              Share a photo, video or text post to start the Reels feed.
            </p>
            <Button asChild variant="pop" className="mt-4">
              <Link to="/new">Create a post</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div
          ref={scroller}
          className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none]"
        >
          {ordered.map((post) => (
            <section
              key={post.id}
              className="h-full min-h-full snap-start snap-always overflow-hidden"
            >
              <PostCard post={post} meId={userId} immersive />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
