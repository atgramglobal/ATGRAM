import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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

function Notifications() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data, refetch, isFetching } = useSuspenseQuery(notificationQuery(userId));
  const unread = data.filter((event) => !event.is_read);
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
      {!data.length && (
        <div className="border-y border-ink py-12 text-center">
          <Bell className="mx-auto mb-4 h-10 w-10 text-notification" />
          <p className="font-bold">No activity yet</p>
        </div>
      )}
      <div className="divide-y divide-ink">
        {data.map((event) => (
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
    </div>
  );
}
