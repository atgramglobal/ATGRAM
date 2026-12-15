import { ChatsHubNav } from "@/components/ChatsHubNav";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Globe2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LoadingFeedback } from "@/components/LoadingFeedback";

type PublicGroup = {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  visibility: "public";
  created_at: string;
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
      return {
        groups: (groups.data ?? []) as PublicGroup[],
        members: (members.data ?? []) as Member[],
      };
    },
  });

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
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Discover public groups</h2>
          <span className="text-xs text-muted-foreground">{query.data.groups.length} groups</span>
        </div>
        {query.data.groups.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">
            No public groups yet. Create the first one.
          </p>
        )}
        {query.data.groups.map((group) => {
          const membership = query.data.members.find(
            (member) => member.community_id === group.id && member.user_id === userId,
          );
          const count = query.data.members.filter(
            (member) => member.community_id === group.id && member.status === "active",
          ).length;
          return (
            <article key={group.id} className="rounded-2xl border-2 border-ink bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words font-bold">
                    <Link
                      to="/communities/$communityId"
                      params={{ communityId: group.id }}
                      className="hover:text-primary"
                    >
                      {group.name}
                    </Link>
                  </h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                    {group.description || "A public group on ATFUN."}
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {count} members · Public
                  </p>
                </div>
                {group.owner_id === userId ? (
                  <span className="text-xs font-bold text-primary">Owner</span>
                ) : (
                  <Button
                    size="sm"
                    variant={membership?.status === "active" ? "outline" : "default"}
                    onClick={() => void toggleMembership(group, membership)}
                  >
                    {membership?.status === "active" ? "Leave" : "Join"}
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
