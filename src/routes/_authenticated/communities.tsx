import { ChatsHubNav } from "@/components/ChatsHubNav";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Globe2, Lock, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";

type Community = {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  created_at: string;
};
type Membership = {
  community_id: string;
  user_id: string;
  role: string;
  status: "active" | "pending";
  profiles?: { username: string } | null;
};
const pendingCommunitySchemaClient = supabase as any;

export const Route = createFileRoute("/_authenticated/communities")({
  head: () => ({
    meta: [
      { title: "Groups & Communities — ATFUN" },
      { name: "description", content: "Find and create ATFUN communities." },
      { property: "og:title", content: "Groups & Communities — ATFUN" },
      { property: "og:description", content: "Find and create ATFUN communities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Communities,
});

function Communities() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery<{
    groups: Community[];
    members: Membership[];
  }>({
    queryKey: ["communities", userId],
    queryFn: async () => {
      const [groups, memberRows] = await Promise.all([
        pendingCommunitySchemaClient
          .from("communities")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        pendingCommunitySchemaClient
          .from("community_members")
          .select("community_id,user_id,role,status,profiles(username)")
          .limit(500),
      ]);
      if (groups.error) throw groups.error;
      if (memberRows.error) throw memberRows.error;
      return {
        groups: (groups.data ?? []) as Community[],
        members: (memberRows.data ?? []) as unknown as Membership[],
      };
    },
  });

  async function createCommunity(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      toast.error("Community names must be at least 3 characters.");
      return;
    }
    setBusy(true);
    const { error } = await pendingCommunitySchemaClient
      .from("communities")
      .insert({ owner_id: userId, name: cleanName, description: description.trim(), visibility });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setName("");
    setDescription("");
    setVisibility("public");
    await qc.invalidateQueries({ queryKey: ["communities", userId] });
    toast.success("Community created");
  }

  async function membershipAction(group: Community, current?: Membership) {
    const key = ["communities", userId];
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
      toast.success(current.status === "pending" ? "Request cancelled" : "You left the community");
    } else {
      const { error } = await pendingCommunitySchemaClient.from("community_members").insert({
        community_id: group.id,
        user_id: userId,
        role: "member",
        status: group.visibility === "public" ? "active" : "pending",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(
        group.visibility === "public" ? "You joined the community" : "Membership request sent",
      );
    }
    await qc.invalidateQueries({ queryKey: key });
  }

  async function approveRequest(member: Membership) {
    const { error } = await pendingCommunitySchemaClient
      .from("community_members")
      .update({ status: "active" })
      .eq("community_id", member.community_id)
      .eq("user_id", member.user_id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Membership request approved");
    await qc.invalidateQueries({ queryKey: ["communities", userId] });
  }

  if (isLoading) return <LoadingFeedback retry={() => void refetch()} />;
  if (isError || !data)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>Communities couldn’t load.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );

  const ownedIds = new Set(
    data.groups.filter((group) => group.owner_id === userId).map((group) => group.id),
  );
  const requests = data.members.filter(
    (member) => ownedIds.has(member.community_id) && member.status === "pending",
  );
  return (
    <div className="space-y-5 px-4 py-4 md:px-0">
      <ChatsHubNav title="PUBLIC GROUPS" icon={Globe2} />
      <header className="flex items-center gap-3">
        <Users className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-extrabold">Groups & Communities</h1>
          <p className="text-sm text-muted-foreground">
            Create a space or join people with shared interests.
          </p>
        </div>
      </header>
      <Link
        to="/menu/$feature"
        params={{ feature: "events" }}
        className="inline-flex min-h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
      >
        🎟️ Open Events & Tickets Center
      </Link>
      <form
        onSubmit={createCommunity}
        className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4"
      >
        <h2 className="text-lg font-bold">Create a community</h2>
        <input
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, 60))}
          maxLength={60}
          minLength={3}
          required
          placeholder="Community name"
          className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
        />
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value.slice(0, 500))}
          maxLength={500}
          rows={2}
          placeholder="What is this community about?"
          className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as "public" | "private")}
            className="rounded-xl border-2 border-ink bg-background px-3 py-2"
          >
            <option value="public">Public — anyone can join</option>
            <option value="private">Private — request to join</option>
          </select>
          <Button type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create community"}
          </Button>
        </div>
      </form>
      {requests.length > 0 && (
        <section className="space-y-2 rounded-2xl border-2 border-ink bg-card p-4">
          <h2 className="font-bold">Membership requests ({requests.length})</h2>
          {requests.map((member) => (
            <div
              key={member.community_id + member.user_id}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span>
                @{member.profiles?.username ?? member.user_id.slice(0, 8)} ·{" "}
                {data.groups.find((group) => group.id === member.community_id)?.name}
              </span>
              <Button size="sm" onClick={() => void approveRequest(member)}>
                Approve
              </Button>
            </div>
          ))}
        </section>
      )}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Discover communities</h2>
          <span className="text-xs text-muted-foreground">{data.groups.length} spaces</span>
        </div>
        {data.groups.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
            No communities yet. Create the first one.
          </p>
        )}
        {data.groups.map((group) => {
          const membership = data.members.find(
            (member) => member.community_id === group.id && member.user_id === userId,
          );
          const count = data.members.filter(
            (member) => member.community_id === group.id && member.status === "active",
          ).length;
          return (
            <article key={group.id} className="rounded-2xl border-2 border-ink bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="break-words font-bold">
                      <Link
                        to="/communities/$communityId"
                        params={{ communityId: group.id }}
                        className="hover:text-primary"
                      >
                        {group.name}
                      </Link>
                    </h3>
                    {group.visibility === "private" ? (
                      <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <Globe2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                    {group.description || "A community on ATFUN."}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {count} members · {group.visibility}
                  </p>
                </div>
                {group.owner_id === userId ? (
                  <span className="text-xs font-bold text-primary">Owner</span>
                ) : (
                  <Button
                    size="sm"
                    variant={membership?.status === "active" ? "outline" : "default"}
                    onClick={() => void membershipAction(group, membership)}
                  >
                    {membership?.status === "active"
                      ? "Leave"
                      : membership?.status === "pending"
                        ? "Cancel request"
                        : group.visibility === "public"
                          ? "Join"
                          : "Request to join"}
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
