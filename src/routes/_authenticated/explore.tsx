import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { type Profile } from "@/lib/atgram";
import { GridImage } from "@/components/GridImage";
import { UserAvatar } from "@/components/UserAvatar";
import { SuggestedPeople } from "@/components/SuggestedPeople";

export const Route = createFileRoute("/_authenticated/explore")({
  head: () => ({ meta: [{ title: "Explore — ATGRAM" }, { name: "description", content: "Find people and photos on ATGRAM." }, { property: "og:title", content: "Explore — ATGRAM" }, { property: "og:description", content: "Find people and photos on ATGRAM." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Explore,
});

function Explore() {
  const { userId } = Route.useRouteContext();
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
    queryKey: ["posts", "explore"],
    queryFn: async () => {
      const { data } = await supabase.from("posts").select("id, image_url, caption, bg_gradient, profiles!posts_user_id_fkey(username)").order("created_at", { ascending: false }).limit(60);
      return data ?? [];
    },
  });

  return (
    <div className="space-y-5">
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
        <SuggestedPeople userId={userId} />
        <div className="grid grid-cols-3 gap-1">
          {grid.data?.map((p) => (
            <Link key={p.id} to="/u/$username" params={{ username: p.profiles?.username ?? "" }}>
              <GridImage path={p.image_url} text={p.caption} background={p.bg_gradient} />
            </Link>
          ))}
        </div>
        </>
      )}
    </div>
  );
}
