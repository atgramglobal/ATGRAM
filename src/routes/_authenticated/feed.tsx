import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";
import { supabase } from "@/integrations/supabase/client";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { SuggestedPeople } from "@/components/SuggestedPeople";
import { StoryRail } from "@/components/StoryRail";
import { Fragment } from "react";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({
    meta: [
      { title: "Home — ATFUN" },
      { name: "description", content: "Your ATFUN feed." },
      { property: "og:title", content: "Home — ATFUN" },
      { property: "og:description", content: "Your ATFUN feed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Feed,
});

function Feed() {
  const { userId } = Route.useRouteContext();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "following" | "videos" | "photos" | "text">("all");
  const [sort, setSort] = useState<"latest" | "popular">("latest");
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["posts", "feed", userId],
      initialPageParam: { offset: 0, discover: null as boolean | null },
      queryFn: async ({ pageParam }) => {
        const pageSize = 25;
        const from = pageParam.offset * pageSize;
        const to = from + pageSize - 1;
        const [follows, hidden] = await Promise.all([
          supabase.from("follows").select("following_id").eq("follower_id", userId),
          supabase.from("hidden_posts").select("post_id").eq("user_id", userId),
        ]);
        if (follows.error) throw follows.error;
        // Older Supabase projects may not yet have migration 0025 applied.
        // A missing optional hide table must not prevent Home from opening.
        const hiddenTableMissing =
          hidden.error?.code === "42P01" || hidden.error?.code === "PGRST205";
        if (hidden.error && !hiddenTableMissing) throw hidden.error;
        const hiddenIds = new Set((hidden.data ?? []).map((row) => row.post_id));
        let discover = pageParam.discover;
        let source: { id: string; user_id: string }[] = [];
        if (discover !== true) {
          const ids = [userId, ...(follows.data ?? []).map((row) => row.following_id)];
          const following = await supabase
            .from("posts")
            .select(POST_SELECT)
            .in("user_id", ids)
            .order("created_at", { ascending: false })
            .range(from, to);
          if (following.error) throw following.error;
          source = following.data ?? [];
          if (pageParam.offset === 0 && source.length === 0) discover = true;
        }
        if (discover === true) {
          const fallback = await supabase
            .from("posts")
            .select(POST_SELECT)
            .order("created_at", { ascending: false })
            .range(from, to);
          if (fallback.error) throw fallback.error;
          source = fallback.data ?? [];
        }
        const posts = source.filter((post) => !hiddenIds.has(post.id)) as unknown as PostRow[];
        return {
          posts,
          followingIds: (follows.data ?? []).map((row) => row.following_id),
          discover: discover === true,
          nextPage:
            source.length === pageSize ? { offset: pageParam.offset + 1, discover } : undefined,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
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
  const pages = data?.pages ?? [];
  const posts = pages
    .flatMap((page) => page.posts)
    .filter((p) => !blocked?.has(p.user_id) && !muted?.has(p.user_id));
  const discover = pages[0]?.discover ?? false;
  const followingIds = new Set(pages[0]?.followingIds ?? []);
  const normalizedSearch = search.trim().toLowerCase();
  const visiblePosts = posts
    .filter((post) => {
      const video = /\.(mp4|webm|mov)(?:[?#].*)?$/i.test(post.image_url ?? "");
      if (filter === "following" && post.user_id !== userId && !followingIds.has(post.user_id))
        return false;
      if (filter === "videos" && !video) return false;
      if (filter === "photos" && (video || post.post_type === "text")) return false;
      if (filter === "text" && post.post_type !== "text") return false;
      if (!normalizedSearch) return true;
      const haystack = [
        post.caption,
        post.location,
        post.alt_text,
        post.profiles?.username,
        post.profiles?.display_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    })
    .sort((a, b) => {
      const latest = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sort === "latest") return latest;
      const scoreA = (a.likes?.length ?? 0) + (a.comments?.[0]?.count ?? 0) * 2;
      const scoreB = (b.likes?.length ?? 0) + (b.comments?.[0]?.count ?? 0) * 2;
      return scoreB - scoreA || latest;
    });

  const retry = () => {
    void refetch();
    void retryBlocks();
    void retryMutes();
  };
  if (isError || blocksError || mutesError)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>Your feed couldn’t load.</p>
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  if (isLoading || blocksLoading || mutesLoading) return <LoadingFeedback retry={retry} />;

  return (
    <div className="space-y-0 md:space-y-6">
      <StoryRail userId={userId} />
      <section
        aria-label="Feed search and filters"
        className="atfun-feed-discovery mx-4 mb-[18px] mt-[14px] space-y-2.5 rounded-[22px] border-2 border-[#eab308] bg-[#facc15] p-[14px] text-[#241b00]"
      >
        <form
          className="atfun-feed-search flex flex-wrap gap-[7px]"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch((value) => value.trim());
          }}
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value.slice(0, 100))}
            type="search"
            maxLength={100}
            placeholder="Search posts, people or hashtags"
            aria-label="Search posts, people or hashtags"
            className="min-w-0 flex-1 rounded-[11px] border border-[#8a6b00] bg-white px-3 py-[11px] text-sm text-[#171717] outline-none focus:ring-2 focus:ring-[#1877f2] max-[380px]:basis-full"
          />
          <Button
            type="submit"
            size="sm"
            className="bg-[#0b315c] text-white hover:bg-[#164879] max-[380px]:flex-1"
          >
            Search
          </Button>
          {search && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-[#8a6b00] bg-white text-[#241b00] max-[380px]:flex-1"
              onClick={() => setSearch("")}
            >
              Clear
            </Button>
          )}
        </form>
        <div
          className="atfun-feed-filters flex flex-wrap gap-[7px]"
          role="group"
          aria-label="Filter feed"
        >
          {(["all", "following", "videos", "photos", "text"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={
                filter === value
                  ? "min-h-9 rounded-[13px] border border-[#8a6b00] bg-white px-2.5 py-2 text-[11px] font-bold capitalize text-[#171717]"
                  : "min-h-9 rounded-[13px] border border-[#8a6b00] bg-transparent px-2.5 py-2 text-[11px] font-bold capitalize text-[#2b2100]"
              }
            >
              {value === "all" ? "All" : value === "text" ? "Text" : value}
            </button>
          ))}
        </div>
        <div
          className="atfun-feed-sort flex flex-wrap items-center gap-[6px] text-xs font-semibold"
          role="group"
          aria-label="Feed ranking"
        >
          <span>Sort:</span>
          {(["latest", "popular"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSort(value)}
              aria-pressed={sort === value}
              className={
                sort === value
                  ? "min-h-9 rounded-[13px] border border-[#8a6b00] bg-white px-2.5 py-2 text-[11px] text-[#171717]"
                  : "min-h-9 rounded-[13px] border border-[#8a6b00] bg-transparent px-2.5 py-2 text-[11px] text-[#2b2100]"
              }
            >
              {value === "latest" ? "Latest" : "Popular"}
            </button>
          ))}
        </div>
      </section>
      {discover && visiblePosts.length > 0 && (
        <p className="rounded-2xl border-2 border-ink bg-sun px-4 py-3 text-sm font-semibold">
          Follow people to fill your feed — here's what's new on ATFUN.
        </p>
      )}
      {data && posts.length === 0 && !hasNextPage && (
        <div className="rounded-3xl border-2 border-ink bg-card p-8 text-center shadow-pop">
          <h2 className="text-2xl font-extrabold">Nothing here yet</h2>
          <p className="mt-2 text-muted-foreground">Be the first to share a photo!</p>
          <Button asChild variant="pop" className="mt-5">
            <Link to="/new">Create a post</Link>
          </Button>
        </div>
      )}
      {posts.length > 0 && visiblePosts.length === 0 && (
        <div className="px-4 py-8 text-center text-sm text-muted-foreground">
          <p className="font-bold text-foreground">No matching posts</p>
          Try another search or feed filter.
        </div>
      )}
      {visiblePosts.map((p, index) => (
        <Fragment key={p.id}>
          <PostCard post={p} meId={userId} />
          {(index + 1) % 5 === 0 && filter === "all" && !normalizedSearch && (
            <SuggestedPeople userId={userId} />
          )}
        </Fragment>
      ))}
      {hasNextPage && (
        <div className="flex justify-center py-5">
          <Button
            variant="outline"
            onClick={() => void fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? "Loading…" : "Load more posts"}
          </Button>
        </div>
      )}
    </div>
  );
}
