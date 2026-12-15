import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";
import { supabase } from "@/integrations/supabase/client";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { SuggestedPeople } from "@/components/SuggestedPeople";
import { StoryRail } from "@/components/StoryRail";
import { Fragment } from "react";
import { getPublicNews, type PublicNewsItem } from "@/lib/news.functions";
import { Search, SlidersHorizontal } from "lucide-react";

const pendingHiddenPostsClient = supabase as any;

function HomeNewsPost({ item }: { item: PublicNewsItem }) {
  const [expanded, setExpanded] = useState(false);
  let publisherDomain = "";
  try {
    publisherDomain = new URL(item.url).hostname.replace(/^www\./, "");
  } catch {
    publisherDomain = "";
  }
  const publisherLogo = publisherDomain
    ? `https://www.google.com/s2/favicons?domain=${publisherDomain}&sz=96`
    : "";
  const canExpand = item.title.length > 100 || (item.summary?.length ?? 0) > 140;
  return (
    <article className="w-full overflow-hidden border-y border-border bg-card">
      <div className="flex items-center gap-3 px-3 py-3">
        <span className="inline-flex shrink-0 items-center rounded-md bg-red-600 px-3 py-2 text-[11px] font-black tracking-wide text-white">
          NEWS ALERTS
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {publisherLogo && (
            <img
              src={publisherLogo}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-7 w-7 shrink-0 rounded-sm bg-white object-contain p-0.5"
            />
          )}
          <span className="truncate text-xs font-bold text-foreground">{item.source}</span>
        </div>
        <span className="shrink-0 text-[10px] text-muted-foreground">
          {Number.isNaN(Date.parse(item.publishedAt))
            ? ""
            : new Date(item.publishedAt).toLocaleDateString()}
        </span>
      </div>
      <div className="relative w-full overflow-hidden bg-black">
        {item.videoUrl ? (
          <video
            src={item.videoUrl}
            controls
            playsInline
            preload="metadata"
            poster={item.image || undefined}
            className="block h-auto max-h-[70svh] w-full object-contain"
          />
        ) : item.image ? (
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="block h-auto max-h-[70svh] min-h-[200px] w-full object-contain"
          />
        ) : (
          <div className="flex min-h-[230px] items-center justify-center bg-gradient-to-b from-sky-500 to-sky-900 text-lg font-black tracking-[0.2em] text-white">
            ATFUN NEWS
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/90 to-transparent px-4 pb-4 pt-12 text-white">
          <h2
            className={`break-words text-base font-bold leading-snug sm:text-lg ${expanded ? "" : "line-clamp-2"}`}
          >
            {item.title}
          </h2>
          {item.summary && (
            <p
              className={`mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-white/95 ${expanded ? "" : "line-clamp-2"}`}
            >
              {item.summary}
            </p>
          )}
          {canExpand && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="mt-2 text-xs font-black underline underline-offset-2"
            >
              {expanded ? "SEE LESS" : "SEE MORE"}
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between px-3 py-2 text-xs text-muted-foreground">
        <span className="font-semibold">ATFUN NEWS</span>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-primary underline"
        >
          Read source
        </a>
      </div>
    </article>
  );
}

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
          pendingHiddenPostsClient.from("hidden_posts").select("post_id").eq("user_id", userId),
        ]);
        if (follows.error) throw follows.error;
        // Older Supabase projects may not yet have migration 0025 applied.
        // A missing optional hide table must not prevent Home from opening.
        const hiddenTableMissing =
          hidden.error?.code === "42P01" || hidden.error?.code === "PGRST205";
        if (hidden.error && !hiddenTableMissing) throw hidden.error;
        const hiddenRows = (hidden.data ?? []) as Array<{ post_id: string }>;
        const hiddenIds = new Set(hiddenRows.map((row) => row.post_id));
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
  const { data: homeNewsData } = useQuery({
    queryKey: ["public-news", "home-feed"],
    queryFn: getPublicNews,
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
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
    <div className="atfun-home-feed mx-auto w-full max-w-[680px] space-y-0 overflow-x-hidden">
      <div className="border-b border-border/70 bg-background">
        <StoryRail userId={userId} />
      </div>
      <section
        aria-label="Feed search and filters"
        className="sticky top-0 z-20 border-b border-border/70 bg-background/95 px-3 py-3 shadow-sm backdrop-blur-md sm:px-4"
      >
        <form
          className="flex min-w-0 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch((value) => value.trim());
          }}
        >
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-muted/65 px-3 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
            <Search className="h-[17px] w-[17px] shrink-0 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value.slice(0, 100))}
              type="search"
              maxLength={100}
              placeholder="Search"
              aria-label="Search posts, people or hashtags"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="shrink-0 text-xs font-semibold text-muted-foreground"
              >
                Clear
              </button>
            )}
          </label>
          <Button
            type="submit"
            size="icon"
            aria-label="Search feed"
            className="h-10 w-10 shrink-0 rounded-full"
          >
            <Search className="h-4 w-4" />
          </Button>
        </form>
        <div
          className="mt-3 flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filter feed"
        >
          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Feed
          </span>
          {(["all", "following", "videos", "photos", "text"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={
                filter === value
                  ? "min-h-8 shrink-0 rounded-full bg-foreground px-3.5 text-xs font-bold capitalize text-background"
                  : "min-h-8 shrink-0 rounded-full border border-border bg-background px-3.5 text-xs font-semibold capitalize text-foreground"
              }
            >
              {value === "all" ? "For you" : value === "text" ? "Text" : value}
            </button>
          ))}
          <span className="mx-1 h-5 w-px shrink-0 bg-border" />
          {(["latest", "popular"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSort(value)}
              aria-pressed={sort === value}
              className={
                sort === value
                  ? "min-h-8 shrink-0 rounded-full bg-primary/10 px-3 text-xs font-bold text-primary"
                  : "min-h-8 shrink-0 rounded-full px-3 text-xs font-medium text-muted-foreground"
              }
            >
              {value === "latest" ? "Recent" : "Popular"}
            </button>
          ))}
        </div>
      </section>
      {(homeNewsData?.items?.length ?? 0) > 0 && (
        <section aria-label="Latest news alerts" className="space-y-3 py-3">
          {homeNewsData!.items.slice(0, 8).map((item) => (
            <HomeNewsPost key={item.id} item={item} />
          ))}
        </section>
      )}
      {discover && visiblePosts.length > 0 && (
        <p className="mx-3 mt-3 rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm font-medium">
          Follow people to fill your feed — here's what's new on ATFUN.
        </p>
      )}
      {data && posts.length === 0 && !hasNextPage && (
        <div className="mx-3 my-5 rounded-2xl border border-border bg-card p-8 text-center">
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
          <div className="border-b border-border/70 bg-card">
            <PostCard post={p} meId={userId} />
          </div>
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
