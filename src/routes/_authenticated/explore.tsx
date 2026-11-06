import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { type Profile } from "@/lib/atgram";
import { GridImage } from "@/components/GridImage";
import { UserAvatar } from "@/components/UserAvatar";
import { SuggestedPeople } from "@/components/SuggestedPeople";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { normalizePostLocation } from "@/lib/post-location";
import { Button } from "@/components/ui/button";
import { MapPin, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/explore")({
  head: () => ({ meta: [{ title: "Explore — ATGRAM" }, { name: "description", content: "Find people and photos on ATGRAM." }, { property: "og:title", content: "Explore — ATGRAM" }, { property: "og:description", content: "Find people and photos on ATGRAM." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Explore,
  validateSearch: (search: Record<string, unknown>): { location?: string } => {
    const location = normalizePostLocation(search["location"]);
    return location ? { location } : {};
  },
});

function Explore() {
  const { userId } = Route.useRouteContext();
  const { location } = Route.useSearch();
  const [q, setQ] = useState("");
  const term = q.trim().replace(/[%,()]/g, "");
  const users = useQuery({
    queryKey: ["users", term],
    enabled: term.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .limit(20);
      return (data ?? []) as Profile[];
    },
  });
  const grid = useQuery({
    queryKey: ["posts", "explore", location ?? null],
    queryFn: async () => {
      let query = supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(60);
      if (location) query = query.eq("location", location);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as PostRow[];
    },
  });

  return (
    <div className="space-y-5">
      {location && <div className="flex items-center gap-2"><MapPin className="h-5 w-5 shrink-0 text-primary" /><h1 className="min-w-0 flex-1 break-words text-xl font-bold">{location}</h1><Button asChild variant="ghost" size="icon"><Link to="/explore" search={{}} aria-label="Clear location filter"><X className="h-4 w-4" /></Link></Button></div>}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search people…"
        className="w-full rounded-full border-2 border-ink bg-card px-5 py-3 outline-none shadow-pop focus:border-primary"
      />
      {term ? (
        <div className="space-y-2">
          {users.data?.length === 0 && <p className="text-muted-foreground">No one found.</p>}
          {users.data?.map((u) => (
            <Link key={u.id} to="/u/$username" params={{ username: u.username }} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-accent">
              <UserAvatar profile={u} size={48} ring />
              <div>
                <p className="font-bold">{u.username}</p>
                <p className="text-sm text-muted-foreground">{u.display_name}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <>
        {!location && <SuggestedPeople userId={userId} />}
        {grid.isError && <p role="alert" className="text-destructive">Couldn’t load posts.<Button variant="ghost" onClick={() => grid.refetch()}>Try again</Button></p>}
        {location && grid.data?.length === 0 && <p className="text-muted-foreground">No posts from this location yet.</p>}
        {location ? <div className="space-y-5">{grid.data?.map((post) => <PostCard key={post.id} post={post} meId={userId} />)}</div> : <div className="grid grid-cols-3 gap-1">
          {grid.data?.map((p) => (
            <Link key={p.id} to="/u/$username" params={{ username: p.profiles?.username ?? "" }}>
              <GridImage path={p.image_url} text={p.caption} background={p.bg_gradient} />
            </Link>
          ))}
        </div>}
        </>
      )}
    </div>
  );
}
