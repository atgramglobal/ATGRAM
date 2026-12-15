import { ChatsHubNav } from "@/components/ChatsHubNav";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Globe2, Users, Search, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { timeAgo } from "@/lib/atfun";

type PublicGroup = {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  visibility: "public";
  created_at: string;
  latestPost?: { body: string; created_at: string; profiles?: { username: string } | null } | null;
};
type Member = { community_id: string; user_id: string; role: string; status: "active" | "pending" };
const pendingCommunitySchemaClient = supabase as any;

export const Route = createFileRoute("/_authenticated/public-groups")({
  head: () => ({
    meta: [
      { title: "Public Groups — ATFUN" },
      { name: "description", content: "Discover and join public ATFUN groups." },
      { property: "og:title", content: "Public Groups — ATFUN" },
      { property: "og:description", content: "Discover and join public ATFUN groups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PublicGroups,
});

function PublicGroups() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState<"all" | "joined">("all");
  const query = useQuery<{ groups: PublicGroup[]; members: Member[] }>({
    queryKey: ["public-groups", userId],
    queryFn: async () => {
      const [groups, members] = await Promise.all([
        pendingCommunitySchemaClient
          .from("communities")
          .select("id,owner_id,name,description,visibility,created_at")
          .eq("visibility", "public")
          .order("created_at", { ascending: false })
          .limit(100),
        pendingCommunitySchemaClient
          .from("community_members")
          .select("community_id,user_id,role,status")
          .limit(1000),
      ]);
      if (groups.error) throw groups.error;
      if (members.error) throw members.error;
      const groupIds = (groups.data ?? []).map((group: PublicGroup) => group.id);
      const { data: posts, error: postsError } = groupIds.length
        ? await pendingCommunitySchemaClient
            .from("community_posts")
            .select(
              "id,community_id,user_id,body,created_at,profiles!community_posts_user_id_fkey(username)",
            )
            .in("community_id", groupIds)
            .order("created_at", { ascending: false })
            .limit(300)
        : { data: [], error: null };
      if (postsError) throw postsError;
      const latestByGroup = new Map<string, PublicGroup["latestPost"]>();
      for (const post of posts ?? []) {
        if (!latestByGroup.has(post.community_id)) latestByGroup.set(post.community_id, post);
      }
      return {
        groups: ((groups.data ?? []) as PublicGroup[]).map((group) => ({
          ...group,
          latestPost: latestByGroup.get(group.id) ?? null,
        })),
        members: (members.data ?? []) as Member[],
      };
    },
  });

  const visibleGroups = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (query.data?.groups ?? []).filter((group) => {
      const matchesSearch =
        !term ||
        group.name.toLocaleLowerCase().includes(term) ||
        group.description.toLocaleLowerCase().includes(term);
      const membership = query.data?.members.find(
        (member) => member.community_id === group.id && member.user_id === userId,
      );
      const isJoined = group.owner_id === userId || membership?.status === "active";
      return matchesSearch && (groupFilter === "all" || isJoined);
    });
  }, [query.data, search, groupFilter, userId]);

  useEffect(() => {
    const channel = supabase
      .channel("atfun-public-groups-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "communities" }, () => {
        void qc.invalidateQueries({ queryKey: ["public-groups", userId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "community_members" }, () => {
        void qc.invalidateQueries({ queryKey: ["public-groups", userId] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);

  async function createPublicGroup(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      toast.error("Group names must be at least 3 characters.");
      return;
    }
    setBusy(true);
    const { error } = await pendingCommunitySchemaClient.from("communities").insert({
      owner_id: userId,
      name: cleanName,
      description: description.trim(),
      visibility: "public",
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setName("");
    setDescription("");
    await qc.invalidateQueries({ queryKey: ["public-groups", userId] });
    toast.success("Public group created");
  }

  async function toggleMembership(group: PublicGroup, current?: Member) {
    if (current?.role === "owner") return;
    if (current) {
      const { error } = await pendingCommunitySchemaClient
        .from("community_members")
        .delete()
        .eq("community_id", group.id)
        .eq("user_id", userId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("You left the group");
    } else {
      const { error } = await pendingCommunitySchemaClient
        .from("community_members")
        .insert({ community_id: group.id, user_id: userId, role: "member", status: "active" });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("You joined the group");
    }
    await qc.invalidateQueries({ queryKey: ["public-groups", userId] });
  }

  if (query.isLoading)
    return (
      <>
        <ChatsHubNav title="PUBLIC GROUPS" icon={Globe2} />
        <div className="px-4 pt-4">
          <LoadingFeedback retry={() => void query.refetch()} />
        </div>
      </>
    );
  if (query.isError || !query.data)
    return (
      <div className="min-h-[100dvh] space-y-3 px-4 pb-24 pt-4">
        <ChatsHubNav title="PUBLIC GROUPS" icon={Globe2} />
        <div role="alert" className="space-y-3 py-10 text-center">
          <p>Public groups couldn’t load. Check your connection and try again.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-5 px-4 pb-[calc(80px+env(safe-area-inset-bottom))] pt-4 md:px-0">
      <ChatsHubNav title="PUBLIC GROUPS" icon={Globe2} />
      <header className="flex items-center gap-3">
        <Globe2 className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-extrabold">Public Groups</h1>
          <p className="text-sm text-muted-foreground">
            Discover open communities and join the conversation.
          </p>
        </div>
      </header>
      <form
        onSubmit={createPublicGroup}
        className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
      >
        <h2 className="text-lg font-bold">Create a public group</h2>
        <input
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, 60))}
          maxLength={60}
          minLength={3}
          required
          placeholder="Public group name"
          className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
        />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value.slice(0, 500))}
          maxLength={500}
          rows={2}
          placeholder="What is this group about?"
          className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create public group"}
          </Button>
        </div>
      </form>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Discover public groups</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{visibleGroups.length} shown</span>
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Refresh public groups"
              onClick={() => void query.refetch()}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search groups by name or description"
            aria-label="Search public groups"
            className="h-11 w-full rounded-xl border-2 border-ink bg-background pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>
        <div className="flex gap-2" role="group" aria-label="Filter public groups">
          <Button
            type="button"
            size="sm"
            variant={groupFilter === "all" ? "default" : "outline"}
            onClick={() => setGroupFilter("all")}
          >
            All groups
          </Button>
          <Button
            type="button"
            size="sm"
            variant={groupFilter === "joined" ? "default" : "outline"}
            onClick={() => setGroupFilter("joined")}
          >
            Joined groups
          </Button>
        </div>
        {query.data.groups.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
            No public groups yet. Create the first one.
          </p>
        )}
        {query.data.groups.length > 0 && visibleGroups.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
            No groups match this search or filter.
          </p>
        )}
        {visibleGroups.map((group) => {
          const membership = query.data.members.find(
            (member) => member.community_id === group.id && member.user_id === userId,
          );
          const count = query.data.members.filter(
            (member) => member.community_id === group.id && member.status === "active",
          ).length;
          return (
            <article
              key={group.id}
              className="flex items-center gap-3 border-b border-border/70 px-1 py-4 last:border-b-0"
            >
              <Link
                to="/communities/$communityId"
                params={{ communityId: group.id }}
                aria-label={"Open " + group.name}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
              >
                <Users className="h-7 w-7" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-bold">
                    <Link
                      to="/communities/$communityId"
                      params={{ communityId: group.id }}
                      className="hover:text-primary"
                    >
                      {group.name}
                    </Link>
                  </h3>
                  <time
                    className="shrink-0 text-xs text-muted-foreground"
                    dateTime={group.latestPost?.created_at ?? group.created_at}
                  >
                    {timeAgo(group.latestPost?.created_at ?? group.created_at)}
                  </time>
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {group.latestPost
                    ? "@" +
                      (group.latestPost.profiles?.username ?? "member") +
                      ": " +
                      group.latestPost.body
                    : group.description || "A public group on ATFUN."}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="h-3 w-3" /> {count} members · Public
                    {group.owner_id === userId ? " · Owner" : ""}
                  </span>
                  {group.owner_id !== userId && (
                    <Button
                      size="sm"
                      className="h-7 px-3 text-xs"
                      variant={membership?.status === "active" ? "outline" : "default"}
                      onClick={() => void toggleMembership(group, membership)}
                    >
                      {membership?.status === "active" ? "Leave" : "Join"}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
