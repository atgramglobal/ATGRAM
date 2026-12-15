import { ChatsHubNav } from "@/components/ChatsHubNav";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Users, Plus, MessageCircle, LockKeyhole, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/groups")({
  head: () => ({
    meta: [
      { title: "Groups — ATFUN" },
      { name: "description", content: "Manage your ATFUN group conversations and invitations." },
      { property: "og:title", content: "Groups — ATFUN" },
      {
        property: "og:description",
        content: "Manage your ATFUN group conversations and invitations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Groups,
});

function Groups() {
  const { userId } = Route.useRouteContext();
  const db = supabase as any;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [usernames, setUsernames] = useState("");
  const [creating, setCreating] = useState(false);
  const [groupSearch, setGroupSearch] = useState("");
  const groupsQuery = useQuery({
    queryKey: ["group-conversations", userId],
    queryFn: async () => {
      const { data: memberships, error } = await db
        .from("group_members")
        .select("conversation_id")
        .eq("user_id", userId);
      if (error) throw error;
      const ids = (memberships ?? []).map((m: { conversation_id: string }) => m.conversation_id);
      if (!ids.length) return [];
      const { data, error: groupError } = await db
        .from("group_conversations")
        .select("*")
        .in("id", ids)
        .order("created_at", { ascending: false });
      if (groupError) throw groupError;

      // Fetch a bounded recent window so the list can show useful previews without
      // downloading every message in every conversation.
      const { data: recentMessages, error: messageError } = await db
        .from("group_messages")
        .select("id,conversation_id,sender_id,body,created_at")
        .in("conversation_id", ids)
        .order("created_at", { ascending: false })
        .limit(200);
      if (messageError) throw messageError;

      const { data: myReceipts, error: receiptError } = await db
        .from("group_message_reads")
        .select("message_id")
        .eq("user_id", userId)
        .in("conversation_id", ids);
      if (receiptError) throw receiptError;
      const readMessageIds = new Set(
        (myReceipts ?? []).map((receipt: { message_id: string }) => receipt.message_id),
      );
      const unreadByGroup = new Map<string, number>();
      for (const message of recentMessages ?? []) {
        if (message.sender_id !== userId && !readMessageIds.has(message.id)) {
          unreadByGroup.set(
            message.conversation_id,
            (unreadByGroup.get(message.conversation_id) ?? 0) + 1,
          );
        }
      }

      const latestByGroup = new Map<
        string,
        { sender_id: string; body: string; created_at: string }
      >();
      for (const message of recentMessages ?? []) {
        if (!latestByGroup.has(message.conversation_id))
          latestByGroup.set(message.conversation_id, message);
      }
      return (data ?? [])
        .map((group: { id: string; created_at: string }) => ({
          ...group,
          latestMessage: latestByGroup.get(group.id) ?? null,
          unreadCount: unreadByGroup.get(group.id) ?? 0,
        }))
        .sort(
          (a: any, b: any) =>
            new Date(b.latestMessage?.created_at ?? b.created_at).getTime() -
            new Date(a.latestMessage?.created_at ?? a.created_at).getTime(),
        );
    },
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel("atfun-private-groups-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "group_members" }, () => {
        void qc.invalidateQueries({ queryKey: ["group-conversations", userId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "group_messages" }, () => {
        void qc.invalidateQueries({ queryKey: ["group-conversations", userId] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    if (creating) return;
    const cleanTitle = title.trim();
    const names = [
      ...new Set(
        usernames
          .split(/[\s,]+/)
          .map((n) => n.replace(/^@/, "").trim().toLowerCase())
          .filter(Boolean),
      ),
    ];
    if (!cleanTitle || !names.length) {
      toast.error("Enter a group name and at least one member username.");
      return;
    }
    setCreating(true);
    try {
      const { data: profiles, error: profileError } = await db
        .from("profiles")
        .select("id,username")
        .in("username", names);
      if (profileError) throw profileError;
      const found = profiles ?? [];
      const missing = names.filter(
        (n) => !found.some((p: { username: string }) => p.username.toLowerCase() === n),
      );
      if (missing.length)
        throw new Error("Couldn't find: " + missing.map((n) => "@" + n).join(", "));
      const { data: group, error } = await db
        .from("group_conversations")
        .insert({ title: cleanTitle, created_by: userId })
        .select()
        .single();
      if (error) throw error;
      const memberIds = [...new Set([userId, ...found.map((p: { id: string }) => p.id)])];
      const { error: memberError } = await db.from("group_members").insert(
        memberIds.map((id) => ({
          conversation_id: group.id,
          user_id: id,
          role: id === userId ? "owner" : "member",
        })),
      );
      if (memberError) {
        await db.from("group_conversations").delete().eq("id", group.id);
        throw memberError;
      }
      setTitle("");
      setUsernames("");
      await qc.invalidateQueries({ queryKey: ["group-conversations", userId] });
      toast.success("Group created.");
      navigate({ to: "/group-chat/$groupId", params: { groupId: group.id } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create group.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-[calc(64px+env(safe-area-inset-bottom))]">
      <ChatsHubNav title="PRIVATE GROUPS" icon={LockKeyhole} />
      <div className="flex items-center gap-3">
        <Users className="h-7 w-7 text-primary" />
        <h1 className="text-3xl font-extrabold">Groups</h1>
      </div>
      <form
        onSubmit={createGroup}
        className="space-y-3 rounded-2xl border-2 border-ink bg-card p-4 shadow-pop"
      >
        <h2 className="text-lg font-bold">Create a group chat</h2>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Group name"
          maxLength={80}
          required
        />
        <Textarea
          value={usernames}
          onChange={(e) => setUsernames(e.target.value)}
          placeholder="Add member usernames (comma or space separated, without @)"
          rows={2}
        />
        <Button type="submit" disabled={creating || !title.trim() || !usernames.trim()}>
          <Plus className="mr-2 h-4 w-4" />
          {creating ? "Creating…" : "Create group"}
        </Button>
      </form>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Your group chats</h2>
          <span className="text-xs text-muted-foreground">
            {groupsQuery.data?.length ?? 0} groups
          </span>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={groupSearch}
            onChange={(event) => setGroupSearch(event.target.value)}
            placeholder="Search your groups"
            aria-label="Search private group chats"
            className="pl-10"
          />
        </div>
        {groupsQuery.isLoading && <p className="text-sm text-muted-foreground">Loading groups…</p>}
        {groupsQuery.isError && (
          <Button variant="outline" onClick={() => void groupsQuery.refetch()}>
            Retry loading groups
          </Button>
        )}
        {!groupsQuery.isLoading && !groupsQuery.isError && groupsQuery.data?.length === 0 && (
          <p className="rounded-xl border border-ink/30 p-5 text-center text-sm text-muted-foreground">
            You haven't joined a group chat yet.
          </p>
        )}
        {groupsQuery.data
          ?.filter((group: { title: string }) =>
            group.title.toLocaleLowerCase().includes(groupSearch.trim().toLocaleLowerCase()),
          )
          .map(
            (group: {
              id: string;
              title: string;
              created_at: string;
              unreadCount: number;
              latestMessage?: { sender_id: string; body: string; created_at: string } | null;
            }) => (
              <Link
                key={group.id}
                to="/group-chat/$groupId"
                params={{ groupId: group.id }}
                className="flex items-center gap-3 rounded-xl border-2 border-ink bg-card p-3 shadow-pop"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MessageCircle />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{group.title}</span>
                  <span
                    className={`block truncate text-xs ${group.unreadCount ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                  >
                    {group.latestMessage
                      ? (group.latestMessage.sender_id === userId ? "You: " : "") +
                        group.latestMessage.body
                      : "No messages yet"}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  {group.unreadCount > 0 && (
                    <span
                      aria-label={group.unreadCount + " unread messages"}
                      className="min-w-5 rounded-full bg-primary px-1.5 py-0.5 text-center text-[10px] font-bold text-primary-foreground"
                    >
                      {group.unreadCount > 99 ? "99+" : group.unreadCount}
                    </span>
                  )}
                  <time
                    className="text-[10px] text-muted-foreground"
                    dateTime={group.latestMessage?.created_at ?? group.created_at}
                  >
                    {new Date(
                      group.latestMessage?.created_at ?? group.created_at,
                    ).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </time>
                </span>
              </Link>
            ),
          )}
      </section>
      <Link to="/inbox" className="text-sm font-semibold text-primary">
        ← Back to Messages
      </Link>
    </div>
  );
}
