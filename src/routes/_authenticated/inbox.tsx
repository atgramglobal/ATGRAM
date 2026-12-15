import { ChatsHubNav } from "@/components/ChatsHubNav";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, X, MessageCircle, RefreshCw, Bell, BellRing } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, type Profile } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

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
  const [search, setSearch] = useState("");
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported",
  );
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["inbox", userId],
    queryFn: async () => {
      const { data: msgs, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      const undeliveredIds = (msgs ?? [])
        .filter((message) => message.recipient_id === userId && !message.delivered_at)
        .map((message) => message.id);
      if (undeliveredIds.length) {
        const { error: deliveryError } = await supabase
          .from("messages")
          .update({ delivered_at: new Date().toISOString() })
          .in("id", undeliveredIds)
          .eq("recipient_id", userId)
          .is("delivered_at", null);
        if (deliveryError) throw deliveryError;
      }
      const latest = new Map<string, NonNullable<typeof msgs>[number]>();
      const unreadCounts = new Map<string, number>();
      for (const m of msgs ?? []) {
        const other = m.sender_id === userId ? m.recipient_id : m.sender_id;
        if (!latest.has(other)) latest.set(other, m);
        if (m.recipient_id === userId && !m.read_at) {
          unreadCounts.set(other, (unreadCounts.get(other) ?? 0) + 1);
        }
      }
      const ids = [...latest.keys()];
      if (!ids.length) return [];
      const { data: profiles } = await supabase.from("profiles").select("*").in("id", ids);
      return ids.flatMap((id) => {
        const profile = profiles?.find((p) => p.id === id) as Profile | undefined;
        const last = latest.get(id);
        return profile && last ? [{ profile, last, unreadCount: unreadCounts.get(id) ?? 0 }] : [];
      });
    },
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel("atfun-inbox-" + userId)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          void qc.invalidateQueries({ queryKey: ["inbox", userId] });
          const message = payload.new as {
            sender_id?: string;
            recipient_id?: string;
            body?: string;
          };
          if (message.recipient_id !== userId || !message.sender_id || message.sender_id === userId)
            return;
          const preview = (message.body || "Sent you a message").slice(0, 120);
          if (
            typeof document !== "undefined" &&
            document.visibilityState === "hidden" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            const notice = new Notification("New ATFUN message", {
              body: preview,
              tag: "atfun-message-" + message.sender_id,
            });
            notice.onclick = () => {
              window.focus();
              window.location.href = "/chat/" + message.sender_id;
              notice.close();
            };
          } else {
            toast("New message", { description: preview });
          }
        },
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, () => {
        void qc.invalidateQueries({ queryKey: ["inbox", userId] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc, userId]);

  async function enableBrowserNotifications() {
    if (!(typeof window !== "undefined" && "Notification" in window)) {
      setNotificationPermission("unsupported");
      toast.error("Browser notifications are not supported on this device.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === "granted") toast.success("Browser message alerts enabled.");
    else toast("Browser alerts were not enabled.");
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return data ?? [];
    return (data ?? []).filter(({ profile, last }) =>
      [profile.username, profile.display_name ?? "", last.body].some((value) =>
        value.toLocaleLowerCase().includes(term),
      ),
    );
  }, [data, search]);

  return (
    <div className="space-y-4 pb-[calc(64px+env(safe-area-inset-bottom))]">
      <ChatsHubNav title="MESSAGES" icon={MessageCircle} />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Messages</h1>
        <div className="flex items-center gap-2">
          {notificationPermission === "default" && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Enable browser message alerts"
              onClick={() => void enableBrowserNotifications()}
            >
              <Bell className="h-4 w-4" />
            </Button>
          )}
          {notificationPermission === "granted" && (
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
              aria-label="Browser message alerts enabled"
            >
              <BellRing className="h-4 w-4" /> Alerts on
            </span>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Refresh conversations"
            onClick={() => void refetch()}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Link
            to="/groups"
            className="rounded-full border-2 border-ink bg-card px-4 py-2 text-sm font-bold shadow-pop"
          >
            Group chats
          </Link>
        </div>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
          className="h-11 w-full rounded-2xl border-2 border-ink bg-card py-2 pl-10 pr-10 text-sm shadow-pop outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        {search && (
          <button
            type="button"
            aria-label="Clear conversation search"
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {isLoading && <div className="h-20 animate-pulse rounded-2xl bg-muted" />}
      {isError && (
        <div role="alert" className="rounded-2xl border-2 border-ink bg-card p-5 text-center">
          <p className="mb-3 text-sm">Your conversations could not be loaded.</p>
          <Button type="button" variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}
      {!isLoading && data?.length === 0 && (
        <p className="rounded-2xl border-2 border-ink bg-card p-6 text-center text-muted-foreground shadow-pop">
          No conversations yet. Visit someone's profile and tap Message.
        </p>
      )}
      {!isLoading && (data?.length ?? 0) > 0 && filtered.length === 0 && (
        <p className="rounded-2xl border-2 border-ink bg-card p-6 text-center text-muted-foreground shadow-pop">
          No conversations match “{search.trim()}”.
        </p>
      )}
      {filtered.map(({ profile, last, unreadCount }) =>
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
              <p className="truncate text-sm text-muted-foreground">
                {last.sender_id === userId ? "You: " : ""}
                {last.body}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="text-xs text-muted-foreground">{timeAgo(last.created_at)}</span>
              {unreadCount > 0 && (
                <span className="min-w-5 rounded-full bg-primary px-1.5 py-0.5 text-center text-[10px] font-bold text-primary-foreground">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </div>
          </Link>
        ) : null,
      )}
    </div>
  );
}
