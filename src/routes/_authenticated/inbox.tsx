import { ChatsHubNav } from "@/components/ChatsHubNav";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, type Profile } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";

export const Route = createFileRoute("/_authenticated/inbox")({
  head: () => ({
    meta: [
      { title: "Messages — ATFUN" },
      { name: "description", content: "Your ATFUN direct messages." },
      { property: "og:title", content: "Messages — ATFUN" },
      { property: "og:description", content: "Your ATFUN direct messages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Inbox,
});

function Inbox() {
  const { userId } = Route.useRouteContext();
  const { data, isLoading } = useQuery({
    queryKey: ["inbox", userId],
    queryFn: async () => {
      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
        .order("created_at", { ascending: false })
        .limit(500);
      const latest = new Map<string, { body: string; created_at: string }>();
      for (const m of msgs ?? []) {
        const other = m.sender_id === userId ? m.recipient_id : m.sender_id;
        if (!latest.has(other)) latest.set(other, m);
      }
      const ids = [...latest.keys()];
      if (!ids.length) return [];
      const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids);
      return ids.flatMap((id) => {
        const profile = profiles?.find((p) => p.id === id) as Profile | undefined;
        const last = latest.get(id);
        return profile && last ? [{ profile, last }] : [];
      });
    },
  });

  return (
    <div className="space-y-4">
      <ChatsHubNav />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Messages</h1>
        <Link
          to="/groups"
          className="rounded-full border-2 border-ink bg-card px-4 py-2 text-sm font-bold shadow-pop"
        >
          Group chats
        </Link>
      </div>
      {isLoading && <div className="h-20 animate-pulse rounded-2xl bg-muted" />}
      {data?.length === 0 && (
        <p className="rounded-2xl border-2 border-ink bg-card p-6 text-center text-muted-foreground shadow-pop">
          No conversations yet. Visit someone's profile and tap Message.
        </p>
      )}
      {data?.map(({ profile, last }) =>
        profile ? (
          <Link
            key={profile.id}
            to="/chat/$userId"
            params={{ userId: profile.id }}
            className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-card p-3 shadow-pop"
          >
            <UserAvatar profile={profile} size={52} ring />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{profile.username}</p>
              <p className="truncate text-sm text-muted-foreground">{last.body}</p>
            </div>
            <span className="text-xs text-muted-foreground">{timeAgo(last.created_at)}</span>
          </Link>
        ) : null,
      )}
    </div>
  );
}
