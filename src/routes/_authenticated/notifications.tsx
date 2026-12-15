import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Bell, CheckCheck, RefreshCw, Settings2, Trash2 } from "lucide-react";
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
  const navigate = useNavigate();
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
    return (
    <section className="relative min-h-[100dvh] w-full bg-white pb-[calc(76px+env(safe-area-inset-bottom))] pt-[calc(58px+env(safe-area-inset-top))] text-black dark:bg-black dark:text-white">
      <header className="fixed inset-x-0 top-0 z-[1300] flex h-[calc(58px+env(safe-area-inset-top))] items-end bg-blue-700 pb-2 text-white shadow-md">
        <div className="relative mx-auto flex h-12 w-full max-w-[720px] items-center justify-center px-3">
          <button
            type="button"
            onClick={() => navigate({ to: "/feed" })}
            aria-label="Back"
            className="absolute left-3 grid size-10 place-items-center rounded-full text-white hover:bg-blue-600"
          >
            <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
          </button>
          <h1 className="m-0 max-w-[70%] truncate text-center text-lg font-black leading-none tracking-normal text-white">
            NOTIFICATIONS
          </h1>
          <span className="absolute right-3 text-xs font-bold text-blue-100">{unread.length} unread</span>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[720px] space-y-3 px-3 py-3 sm:px-4">
        <FollowRequests meId={userId} />

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${filter === "all" ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-transparent text-current dark:border-slate-700"}`}
          >
            ALL ({visibleData.length})
          </button>
          <button
            type="button"
            aria-pressed={filter === "unread"}
            onClick={() => setFilter("unread")}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${filter === "unread" ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-transparent text-current dark:border-slate-700"}`}
          >
            UNREAD ({unread.length})
          </button>
          <span className="ml-auto text-xs font-semibold text-slate-500 dark:text-slate-400">
            {visibleData.length} total
          </span>
        </div>

        <details
          open={preferencesOpen}
          onToggle={(event) => setPreferencesOpen(event.currentTarget.open)}
          className="block rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
        >
          <summary className="cursor-pointer font-bold">Notification preferences</summary>
          <p className="my-2 text-xs text-slate-600 dark:text-slate-300">
            Choose which activity appears in this account’s notification centre. These preferences are saved on this device.
          </p>
          {preferenceRows.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-3 border-t border-slate-200 py-2 dark:border-slate-800">
              <span className="text-sm">{label}</span>
              <button
                type="button"
                aria-pressed={preferences[key] !== false}
                onClick={() => savePreferences({ ...preferences, [key]: preferences[key] === false })}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${preferences[key] !== false ? "border-blue-700 bg-blue-700 text-white" : "border-slate-400"}`}
              >
                {preferences[key] !== false ? "On" : "Off"}
              </button>
            </div>
          ))}
        </details>

        {groups.length ? (
          groups.map((group) => (
            <section key={group.label} className="space-y-2">
              <h2 className="px-1 pt-2 text-sm font-extrabold text-blue-700 dark:text-blue-400">{group.label}</h2>
              {group.events.map((event) => (
                <Link
                  key={event.event_id}
                  to="/u/$username"
                  params={{ username: event.profile.username }}
                  aria-label={`Open notification from @${event.profile.username}`}
                  onClick={() => {
                    if (!event.is_read) read.mutate([event]);
                  }}
                  className={`flex min-h-[76px] w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left no-underline transition-colors hover:border-blue-500 ${event.is_read ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950" : "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-slate-900"}`}
                >
                  <UserAvatar profile={event.profile} size={42} />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm leading-snug text-slate-950 dark:text-white">
                      <b>{event.profile.display_name || "@" + event.profile.username}</b>{" "}
                      {descriptions[event.kind] ?? "interacted with you"}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>@{event.profile.username}</span>
                      <span>•</span>
                      <time dateTime={event.created_at}>
                        {new Date(event.created_at).toLocaleString(undefined, {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                      {event.post_id && <><span>•</span><span>Post activity</span></>}
                    </span>
                  </span>
                  {!event.is_read && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" aria-label="Unread" />}
                </Link>
              ))}
            </section>
          ))
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-12 text-center dark:border-slate-800 dark:bg-slate-950">
            <Bell className="mx-auto mb-3 h-10 w-10 text-blue-600" />
            <h2 className="font-bold">{filter === "unread" ? "You are all caught up" : "No notifications yet"}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {filter === "unread" ? "There are no unread notifications." : "Likes, comments, replies, new followers and story reactions will appear here."}
            </p>
          </div>
        )}
      </div>

      <nav aria-label="Notification actions" className="fixed inset-x-0 bottom-0 z-[1300] border-t-2 border-blue-900 bg-blue-700 pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-4px_14px_rgba(0,0,0,0.18)]">
        <div className="mx-auto flex min-h-[64px] w-full max-w-[720px] items-center gap-2 overflow-x-auto px-3 py-2">
          <button
            type="button"
            disabled={!unread.length || read.isPending}
            onClick={() => read.mutate(unread)}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold disabled:opacity-40"
          >
            <CheckCheck className="h-4 w-4" /> MARK ALL READ
          </button>
          <button
            type="button"
            disabled={!visibleData.length}
            onClick={clearAll}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" /> CLEAR ALL
          </button>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch().catch(() => toast.error("Couldn’t refresh notifications"))}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> REFRESH
          </button>
          <button
            type="button"
            onClick={() => {
              setPreferencesOpen((open) => !open);
              document.querySelector("details")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold"
          >
            <Settings2 className="h-4 w-4" /> SETTINGS
          </button>
        </div>
      </nav>
    </section>
  );
}
