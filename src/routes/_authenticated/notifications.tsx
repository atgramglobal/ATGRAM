import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Bell, Check, CheckCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { notificationQuery, markActivityRead, type Activity } from "@/lib/notifications";
import { timeAgo } from "@/lib/atfun";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/UserAvatar";
import { FollowRequests } from "@/components/FollowRequests";
import { LoadingFeedback } from "@/components/LoadingFeedback";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — ATFUN" },
      {
        name: "description",
        content: "Your ATFUN likes, comments, followers and follow requests.",
      },
      { property: "og:title", content: "Notifications — ATFUN" },
      {
        property: "og:description",
        content: "Your ATFUN likes, comments, followers and follow requests.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(notificationQuery(context.userId)),
  pendingComponent: LoadingFeedback,
  component: Notifications,
});

const descriptions: Record<string, string> = {
  like: "liked your post",
  comment: "commented on your post",
  follow: "started following you",
  request: "requested to follow you",
  mention: "mentioned you in a post",
};

type NotificationFilter = "all" | "unread" | "mentions" | "follows";

function Notifications() {
  const { userId } = Route.useRouteContext();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [preferences, setPreferences] = useState<Record<string, boolean>>({
    likes: true,
    comments: true,
    replies: true,
    followers: true,
    stories: true,
  });
  useEffect(() => {
    try {
      const saved = localStorage.getItem("atfun_settings_v1_" + userId);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPreferences((current) => ({ ...current, ...(parsed.notifications ?? {}) }));
      }
    } catch {
      toast.error("Could not load your notification preferences.");
    }
  }, [userId]);
  const qc = useQueryClient();
  const { data, refetch, isFetching } = useSuspenseQuery(notificationQuery(userId));
  const visibleData = useMemo(
    () =>
      data.filter((event) => {
        if (event.kind === "like") return preferences.likes !== false;
        if (event.kind === "comment")
          return preferences.comments !== false && preferences.replies !== false;
        if (event.kind === "reply" || event.kind === "comment_reply")
          return preferences.replies !== false;
        if (event.kind === "follow" || event.kind === "request")
          return preferences.followers !== false;
        if (event.kind === "story_reaction") return preferences.stories !== false;
        return true;
      }),
    [data, preferences],
  );
  const unread = visibleData.filter((event) => !event.is_read);
  const filtered = useMemo(() => {
    if (filter === "unread") return visibleData.filter((event) => !event.is_read);
    if (filter === "mentions") return visibleData.filter((event) => event.kind === "mention");
    if (filter === "follows")
      return visibleData.filter((event) => event.kind === "follow" || event.kind === "request");
    return visibleData;
  }, [visibleData, filter]);
  const read = useMutation({
    mutationFn: (events: Activity[]) => markActivityRead(userId, events),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", userId] }),
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          <Bell className="h-6 w-6 fill-notification text-notification" /> Notifications
        </h1>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Refresh notifications"
            title="Refresh notifications"
            disabled={isFetching}
            onClick={() => refetch().catch(() => toast.error("Couldn’t refresh notifications"))}
          >
            <RefreshCw />
          </Button>
          <Button
            variant="outline"
            disabled={!unread.length || read.isPending}
            onClick={() => read.mutate(unread)}
          >
            <CheckCheck /> Mark all read
          </Button>
        </div>
      </div>
      <FollowRequests meId={userId} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter notifications">
        {(
          [
            { value: "all", label: "All " + visibleData.length },
            { value: "unread", label: "Unread " + unread.length },
            { value: "mentions", label: "Mentions" },
            { value: "follows", label: "Follows" },
          ] as const
        ).map((item) => (
          <Button
            key={item.value}
            type="button"
            size="sm"
            variant={filter === item.value ? "default" : "outline"}
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      {!visibleData.length && (
        <div className="border-y border-ink py-12 text-center">
          <Bell className="mx-auto mb-4 h-10 w-10 text-notification" />
          <p className="font-bold">No activity yet</p>
        </div>
      )}
      <div className="divide-y divide-ink">
        {filtered.map((event) => (
          <div
            key={event.event_id}
            className={`flex items-center gap-3 py-4 ${event.is_read ? "" : "bg-accent/40"}`}
          >
            <Link
              to="/u/$username"
              params={{ username: event.profile.username }}
              aria-label={`View @${event.profile.username}`}
            >
              <UserAvatar profile={event.profile} size={42} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                to="/u/$username"
                params={{ username: event.profile.username }}
                className="break-words font-bold"
              >
                @{event.profile.username}
              </Link>
              <p className="text-sm">{descriptions[event.kind] ?? "interacted with you"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{timeAgo(event.created_at)} ago</p>
            </div>
            {!event.is_read && (
              <Button
                variant="ghost"
                size="icon"
                title="Mark as read"
                aria-label={`Mark activity from @${event.profile.username} as read`}
                disabled={read.isPending}
                onClick={() => read.mutate([event])}
              >
                <Check />
              </Button>
            )}
          </div>
        ))}
      </div>
      {visibleData.length > 0 && filtered.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {filter === "unread"
            ? "You’re all caught up."
            : filter === "mentions"
              ? "No mentions yet."
              : "No follow activity yet."}
        </p>
      )}
    </div>
  );
}
