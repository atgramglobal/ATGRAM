import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Bell, Check, RefreshCw } from "lucide-react";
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
  reply: "replied to your comment",
  comment_reply: "replied to your comment",
  follow: "started following you",
  request: "requested to follow you",
  mention: "mentioned you in a post",
  story_reaction: "reacted to your story",
};

type NotificationFilter = "all" | "unread";

const preferenceRows = [
  ["likes", "Post likes"],
  ["comments", "Comments"],
  ["replies", "Replies"],
  ["followers", "New followers"],
  ["stories", "Story reactions"],
] as const;

function groupLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Earlier";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return "This week";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

function Notifications() {
  const { userId } = Route.useRouteContext();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferences, setPreferences] = useState<Record<string, boolean>>({
    likes: true,
    comments: true,
    replies: true,
    followers: true,
    stories: true,
  });
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("atfun_settings_v1_" + userId);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPreferences((current) => ({ ...current, ...(parsed.notifications ?? {}) }));
      }
      const dismissed = localStorage.getItem("atfun_alert_dismissed_" + userId);
      if (dismissed) setDismissedIds(JSON.parse(dismissed));
    } catch {
      toast.error("Could not load your notification preferences.");
    }
    const syncPreferences = () => {
      try {
        const saved = localStorage.getItem("atfun_settings_v1_" + userId);
        const parsed = saved ? JSON.parse(saved) : {};
        setPreferences((current) => ({ ...current, ...(parsed.notifications ?? {}) }));
      } catch {
        toast.error("Could not refresh your notification preferences.");
      }
    };
    window.addEventListener("atfun-settings-update", syncPreferences);
    window.addEventListener("storage", syncPreferences);
    return () => {
      window.removeEventListener("atfun-settings-update", syncPreferences);
      window.removeEventListener("storage", syncPreferences);
    };
  }, [userId]);
  const qc = useQueryClient();
  const { data, refetch, isFetching } = useSuspenseQuery(notificationQuery(userId));
  const visibleData = useMemo(
    () =>
      data.filter((event) => {
        if (dismissedIds.includes(event.event_id)) return false;
        if (event.kind === "like") return preferences["likes"] !== false;
        if (event.kind === "comment") return preferences["comments"] !== false;
        if (event.kind === "reply" || event.kind === "comment_reply")
          return preferences["replies"] !== false;
        if (event.kind === "follow" || event.kind === "request")
          return preferences["followers"] !== false;
        if (event.kind === "story_reaction") return preferences["stories"] !== false;
        return true;
      }),
    [data, preferences, dismissedIds],
  );
  const unread = visibleData.filter((event) => !event.is_read);
  const filtered = filter === "unread" ? unread : visibleData;
  const groups = useMemo(() => {
    const result: { label: string; events: Activity[] }[] = [];
    filtered.forEach((event) => {
      const label = groupLabel(event.created_at);
      let group = result.find((item) => item.label === label);
      if (!group) {
        group = { label, events: [] };
        result.push(group);
      }
      group.events.push(event);
    });
    return result;
  }, [filtered]);
  const read = useMutation({
    mutationFn: (events: Activity[]) => markActivityRead(userId, events),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", userId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  function savePreferences(next: Record<string, boolean>) {
    setPreferences(next);
    try {
      const key = "atfun_settings_v1_" + userId;
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      localStorage.setItem(key, JSON.stringify({ ...saved, notifications: next }));
      window.dispatchEvent(new Event("atfun-settings-update"));
      toast.success("Notification preferences saved");
    } catch {
      toast.error("Could not save notification preferences");
    }
  }

  function clearRead() {
    const readIds = visibleData.filter((event) => event.is_read).map((event) => event.event_id);
    if (!readIds.length) return;
    const next = [...new Set([...dismissedIds, ...readIds])].slice(-5000);
    setDismissedIds(next);
    try {
      localStorage.setItem("atfun_alert_dismissed_" + userId, JSON.stringify(next));
      toast.success(readIds.length + " read notification(s) cleared from this view");
    } catch {
      toast.error("Could not clear read notifications");
    }
  }

  return (
    <section className="min-h-[calc(100dvh-120px)] w-full rounded-none bg-[linear-gradient(155deg,#24103f_0%,#321653_55%,#251044_100%)] p-3 text-white sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="m-0 text-xl font-extrabold sm:text-2xl">Notifications &amp; Activity</h1>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-xs text-purple-100">{unread.length} unread</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Refresh notifications"
            title="Refresh notifications"
            disabled={isFetching}
            onClick={() => refetch().catch(() => toast.error("Couldn’t refresh notifications"))}
            className="text-white hover:bg-purple-800"
          >
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      <details
        open={preferencesOpen}
        onToggle={(event) => setPreferencesOpen(event.currentTarget.open)}
        className="my-3 block rounded-[15px] border border-[#8055a8] bg-[#402064] p-3"
      >
        <summary className="cursor-pointer font-bold text-white">Notification preferences</summary>
        <p className="my-2 text-sm text-purple-100">
          Choose which activity appears in this account’s notification centre. These preferences are
          saved on this device.
        </p>
        {preferenceRows.map(([key, label]) => (
          <div
            key={key}
            className="flex items-center justify-between gap-3 border-t border-purple-300/20 py-2"
          >
            <span className="text-sm">{label}</span>
            <button
              type="button"
              aria-pressed={preferences[key] !== false}
              onClick={() => savePreferences({ ...preferences, [key]: preferences[key] === false })}
              className={`rounded-full border border-[#c4a2e8] px-3 py-1 text-xs font-bold text-white ${preferences[key] !== false ? "bg-[#7c3aed]" : "bg-[#402064]"}`}
            >
              {preferences[key] !== false ? "On" : "Off"}
            </button>
          </div>
        ))}
      </details>

      <FollowRequests meId={userId} />

      <div className="my-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
          className={`rounded-full border border-[#c4a2e8] px-3 py-2 text-xs font-semibold text-white ${filter === "all" ? "border-[#c4b5fd] bg-[#7c3aed]" : "bg-[#402064]"}`}
        >
          All ({visibleData.length})
        </button>
        <button
          type="button"
          aria-pressed={filter === "unread"}
          onClick={() => setFilter("unread")}
          className={`rounded-full border border-[#c4a2e8] px-3 py-2 text-xs font-semibold text-white ${filter === "unread" ? "border-[#c4b5fd] bg-[#7c3aed]" : "bg-[#402064]"}`}
        >
          Unread ({unread.length})
        </button>
        <span className="flex-1" />
        <button
          type="button"
          disabled={!unread.length || read.isPending}
          onClick={() => read.mutate(unread)}
          className="rounded-full border border-[#c4a2e8] bg-[#402064] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          Mark all as read
        </button>
        <button
          type="button"
          disabled={!visibleData.some((event) => event.is_read)}
          onClick={clearRead}
          className="rounded-full border border-[#c4a2e8] bg-[#402064] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          Clear read
        </button>
      </div>

      {groups.length ? (
        groups.map((group) => (
          <section key={group.label} className="mb-4">
            <h2 className="mb-2 mt-4 text-sm font-bold text-purple-200">{group.label}</h2>
            <div className="grid gap-2">
              {group.events.map((event) => (
                <div
                  key={event.event_id}
                  className={`flex w-full items-center justify-between gap-3 rounded-[15px] border px-3 py-3 text-left leading-relaxed ${event.is_read ? "border-[#8055a8] bg-[#402064]" : "border-[#c4a2e8] bg-[#512879]"}`}
                >
                  <Link
                    to="/u/$username"
                    params={{ username: event.profile.username }}
                    aria-label={`View @${event.profile.username}`}
                    className="flex min-w-0 flex-1 items-center gap-3 text-white"
                    onClick={() => {
                      if (!event.is_read) read.mutate([event]);
                    }}
                  >
                    <UserAvatar profile={event.profile} size={42} />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm">
                        <b>{event.profile.display_name || "@" + event.profile.username}</b>{" "}
                        {descriptions[event.kind] ?? "interacted with you"}
                      </span>
                      <span className="mt-1 block text-xs text-purple-200">
                        {timeAgo(event.created_at)}
                      </span>
                    </span>
                  </Link>
                  {!event.is_read ? (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-fuchsia-300"
                      aria-label="Unread"
                    />
                  ) : (
                    <button
                      type="button"
                      title="Mark as unread"
                      aria-label={`Mark activity from @${event.profile.username} as unread is not available`}
                      disabled
                      className="hidden"
                    >
                      <Check />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="py-12 text-center text-purple-100">
          <Bell className="mx-auto mb-3 h-10 w-10 text-fuchsia-300" />
          <h2 className="font-bold">
            {filter === "unread" ? "You are all caught up" : "No notifications yet"}
          </h2>
          <p className="mt-2 text-sm">
            {filter === "unread"
              ? "There are no unread notifications."
              : "Likes, comments, replies, new followers and story reactions will appear here."}
          </p>
        </div>
      )}
    </section>
  );
}
