import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/reels")({
  head: () => ({
    meta: [
      { title: "Posts — ATFUN" },
      {
        name: "description",
        content: "Browse all posts from the ATFUN community in a full-screen vertical feed.",
      },
      { property: "og:title", content: "Posts — ATFUN" },
      {
        property: "og:description",
        content: "Browse all posts from the ATFUN community in a full-screen vertical feed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
  // The Posts tab includes every post type, not just short videos.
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
        (feedMode !== "following" ||
          post.user_id === userId ||
          followingIds.includes(post.user_id)),
    )
    .sort((a, b) => {
      if (feedMode === "popular")
        return (
          (b.likes?.length ?? 0) - (a.likes?.length ?? 0) ||
          b.created_at.localeCompare(a.created_at)
        );
      if (feedMode === "for-you") {
        const score = (post: PostRow) =>
          (post.likes?.length ?? 0) * 3 +
          (post.comments ?? []).reduce((sum, item) => sum + (item.count ?? 0), 0) * 2 +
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
    <div className="flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden bg-white text-black dark:bg-black dark:text-white">
      <header className="z-20 flex h-11 min-h-11 max-h-11 shrink-0 items-center justify-start gap-2 border-b-2 border-blue-800 bg-blue-700 px-3 py-0 text-white">
        <button
          type="button"
          onClick={() => navigate({ to: "/feed" })}
          aria-label="Close Posts and return to Home"
          className="grid h-8 w-8 shrink-0 place-items-center text-white hover:bg-white/15"
        >
          <X className="h-6 w-6" strokeWidth={3.5} />
        </button>
        <span className="mr-auto text-sm font-black tracking-wide text-white">POSTS</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((value) => !value)}
            aria-label="Search posts"
            aria-expanded={searchOpen}
            className="text-white hover:text-blue-100"
          >
            <Search className="h-4 w-4" />
          </button>
          <div className="inline-flex items-center gap-2">
            <span className="text-[11px] font-black tracking-wide text-white">AUTOSCROLL</span>
            <button
              type="button"
              onClick={() => setAutoScroll((value) => !value)}
              aria-label={autoScroll ? "Turn autoscroll off" : "Turn autoscroll on"}
              aria-pressed={autoScroll}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${autoScroll ? "bg-red-600" : "bg-blue-600"}`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${autoScroll ? "translate-x-[18px]" : "translate-x-[3px]"}`}
              />
            </button>
            <span className="min-w-6 text-[10px] font-black text-white">
              {autoScroll ? "ON" : "OFF"}
            </span>
          </div>
        </div>
      </header>
      {searchOpen && (
        <div className="z-30 shrink-0 border-b border-border bg-background px-3 py-2">
          <input
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search creators or captions"
            className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>
      )}
      {isError || followingError || blocksError || mutesError ? (
        <div
          role="alert"
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center"
        >
          <p>Posts couldn’t load.</p>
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
            <h2 className="text-xl font-extrabold">No posts yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Posts shared by you and the ATFUN community will appear here.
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
