import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Bell, CheckCheck, RefreshCw, Settings2, Trash2, Newspaper } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { notificationQuery, markActivityRead, type Activity } from "@/lib/notifications";
import { filterRecentNewsItems, getPublicNews } from "@/lib/news.functions";
import { UserAvatar } from "@/components/UserAvatar";
import { FollowRequests } from "@/components/FollowRequests";
import { LoadingFeedback } from "@/components/LoadingFeedback";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — ATFUN" },
      { name: "description", content: "Your ATFUN activity and latest news alerts." },
      { property: "og:title", content: "Notifications — ATFUN" },
      { property: "og:description", content: "Your ATFUN activity and latest news alerts." },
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
  tag: "tagged you in a post",
  collaboration: "invited you to collaborate on a post",
  story_reaction: "reacted to your story",
  message: "sent you a message",
  repost: "reposted your post",
  share: "shared your post",
  live: "started a live video",
};

const preferenceRows = [
  ["likes", "Post likes"],
  ["comments", "Comments"],
  ["replies", "Comment replies"],
  ["mentions", "Mentions and tags"],
  ["followers", "New followers"],
  ["requests", "Follow requests"],
  ["messages", "Messages and chat requests"],
  ["stories", "Story reactions and replies"],
  ["reposts", "Reposts"],
  ["shares", "Post shares"],
  ["live", "Live video alerts"],
  ["news", "News alerts"],
] as const;

type PreferenceKey = (typeof preferenceRows)[number][0];
type Preferences = Record<PreferenceKey, boolean>;
const defaultPreferences: Preferences = {
  likes: true,
  comments: true,
  replies: true,
  mentions: true,
  followers: true,
  requests: true,
  messages: true,
  stories: true,
  reposts: true,
  shares: true,
  live: true,
  news: true,
};

function preferenceForKind(kind: string): PreferenceKey {
  if (["like", "post_like"].includes(kind)) return "likes";
  if (["comment"].includes(kind)) return "comments";
  if (["reply", "comment_reply"].includes(kind)) return "replies";
  if (["mention", "tag"].includes(kind)) return "mentions";
  if (["follow"].includes(kind)) return "followers";
  if (["request", "follow_request"].includes(kind)) return "requests";
  if (["message", "chat", "message_request"].includes(kind)) return "messages";
  if (["story_reaction", "story_reply"].includes(kind)) return "stories";
  if (["repost"].includes(kind)) return "reposts";
  if (["share"].includes(kind)) return "shares";
  if (["live", "live_started"].includes(kind)) return "live";
  return "mentions";
}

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
  const queryClient = useQueryClient();
  const {
    data: activity = [],
    isFetching: activityFetching,
    refetch: refetchActivity,
  } = useQuery(notificationQuery(userId));
  const {
    data: newsData,
    isFetching: newsFetching,
    refetch: refetchNews,
  } = useQuery({
    queryKey: ["public-news", "notifications", userId],
    queryFn: getPublicNews,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    refetchOnWindowFocus: true,
  });
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    const syncPreferences = () => {
      try {
        const saved = localStorage.getItem("atfun_settings_v1_" + userId);
        const parsed = saved ? JSON.parse(saved) : {};
        setPreferences({ ...defaultPreferences, ...(parsed.notifications ?? {}) });
        const dismissed = localStorage.getItem("atfun_alert_dismissed_" + userId);
        if (dismissed) setDismissedIds(JSON.parse(dismissed));
      } catch {
        toast.error("Could not load your notification preferences.");
      }
    };
    syncPreferences();
    window.addEventListener("atfun-settings-update", syncPreferences);
    window.addEventListener("storage", syncPreferences);
    return () => {
      window.removeEventListener("atfun-settings-update", syncPreferences);
      window.removeEventListener("storage", syncPreferences);
    };
  }, [userId]);

  const savePreferences = (next: Preferences) => {
    setPreferences(next);
    try {
      const key = "atfun_settings_v1_" + userId;
      const saved = localStorage.getItem(key);
      const parsed = saved ? JSON.parse(saved) : {};
      localStorage.setItem(key, JSON.stringify({ ...parsed, notifications: next }));
      window.dispatchEvent(new Event("atfun-settings-update"));
    } catch {
      toast.error("Could not save notification preferences.");
    }
  };

  async function respondToCollaboration(event: Activity, accept: boolean) {
    const inviteId = event.event_id.startsWith("collaboration:")
      ? event.event_id.slice("collaboration:".length)
      : "";
    if (!inviteId) return;
    const { error } = await (supabase as any).rpc("respond_post_collaboration", {
      _invite: inviteId,
      _accept: accept,
    });
    if (error) {
      toast.error(error.message || "Could not respond to this invitation.");
      return;
    }
    toast.success(
      accept ? "Collaboration invitation accepted." : "Collaboration invitation declined.",
    );
    await queryClient.invalidateQueries({ queryKey: ["notifications", userId] });
    await queryClient.invalidateQueries({ queryKey: ["posts"] });
  }

  const read = useMutation({
    mutationFn: (events: Activity[]) => markActivityRead(userId, events),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications", userId] }),
    onError: () => toast.error("Could not mark notifications as read."),
  });

  const filteredActivity = useMemo(
    () =>
      activity.filter(
        (event) =>
          preferences[preferenceForKind(event.kind)] !== false &&
          !dismissedIds.includes(event.event_id),
      ),
    [activity, preferences, dismissedIds],
  );
  const newsItems = useMemo(
    () =>
      filterRecentNewsItems(newsData?.items ?? [])
        .filter((item) => !dismissedIds.includes("news:" + item.id))
        .slice(0, 30),
    [newsData, dismissedIds],
  );
  const visibleActivity =
    filter === "unread" ? filteredActivity.filter((event) => !event.is_read) : filteredActivity;
  const visibleNews = preferences.news && filter === "all" ? newsItems : [];
  const unread = filteredActivity.filter((event) => !event.is_read);
  const grouped = useMemo(() => {
    const entries = [
      ...visibleActivity.map((event) => ({
        type: "activity" as const,
        id: event.event_id,
        timestamp: event.created_at,
        event,
      })),
      ...visibleNews.map((item) => ({
        type: "news" as const,
        id: "news:" + item.id,
        timestamp: item.publishedAt,
        item,
      })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const map = new Map<string, typeof entries>();
    for (const entry of entries) {
      const label = groupLabel(entry.timestamp);
      map.set(label, [...(map.get(label) ?? []), entry]);
    }
    return [...map.entries()].map(([label, items]) => ({ label, items }));
  }, [visibleActivity, visibleNews]);

  const clearAll = () => {
    const ids = [
      ...filteredActivity.map((event) => event.event_id),
      ...newsItems.map((item) => "news:" + item.id),
    ];
    const next = [...new Set([...dismissedIds, ...ids])].slice(-5000);
    setDismissedIds(next);
    try {
      localStorage.setItem("atfun_alert_dismissed_" + userId, JSON.stringify(next));
      toast.success("Notifications cleared from this view.");
    } catch {
      toast.error("Could not clear notifications.");
    }
  };

  const markAllRead = () => {
    if (unread.length) read.mutate(unread);
  };

  const refreshAll = async () => {
    await Promise.all([refetchActivity(), refetchNews()]);
  };

  const totalCount = filteredActivity.length + (preferences.news ? newsItems.length : 0);
  const isFetching = activityFetching || newsFetching;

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
          <span className="absolute right-3 text-xs font-bold text-blue-100">
            {unread.length} unread
          </span>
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
            ALL ({totalCount})
          </button>
          <button
            type="button"
            aria-pressed={filter === "unread"}
            onClick={() => setFilter("unread")}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${filter === "unread" ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-transparent text-current dark:border-slate-700"}`}
          >
            UNREAD ({unread.length})
          </button>
          <button
            type="button"
            onClick={() => setPreferencesOpen((open) => !open)}
            aria-expanded={preferencesOpen}
            className="ml-auto flex items-center gap-1 text-xs font-bold text-blue-700 dark:text-blue-400"
          >
            <Settings2 className="h-4 w-4" /> SETTINGS
          </button>
        </div>

        {preferencesOpen && (
          <section
            aria-label="Notification settings"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 dark:border-slate-800 dark:bg-slate-950"
          >
            <h2 className="py-3 text-sm font-black">CHOOSE YOUR NOTIFICATIONS</h2>
            <p className="pb-2 text-xs text-slate-600 dark:text-slate-300">
              Turn each type on or off. Your choices are saved for this account on this device.
            </p>
            {preferenceRows.map(([key, label]) => {
              const enabled = preferences[key] !== false;
              return (
                <div
                  key={key}
                  className="flex min-h-[50px] items-center justify-between gap-3 border-t border-slate-200 py-2 dark:border-slate-800"
                >
                  <span className="text-sm font-semibold">{label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={label}
                    onClick={() => savePreferences({ ...preferences, [key]: !enabled })}
                    className={`relative flex h-8 min-w-[66px] shrink-0 items-center justify-center rounded-full border text-xs font-black transition-colors ${enabled ? "border-blue-700 bg-blue-700 text-white" : "border-slate-400 bg-slate-200 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"}`}
                  >
                    {enabled ? "ON" : "OFF"}
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {grouped.map((group) => (
          <section key={group.label} className="space-y-2">
            <h2 className="px-1 pt-2 text-sm font-extrabold text-blue-700 dark:text-blue-400">
              {group.label}
            </h2>
            {group.items.map((entry) =>
              entry.type === "news" ? (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    try {
                      window.sessionStorage.setItem("atfun_open_news_alert_id", entry.item.id);
                    } catch {
                      toast.error("Could not open this news alert.");
                      return;
                    }
                    setDismissedIds((current) =>
                      current.includes(entry.id) ? current : [...current, entry.id],
                    );
                    void navigate({ to: "/menu/$feature", params: { feature: "news" } });
                  }}
                  aria-label={`Open news alert: ${entry.item.title}`}
                  className="flex min-h-[76px] w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-slate-950"
                >
                  {entry.item.image ? (
                    <img
                      src={entry.item.image}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-14 w-20 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span className="grid h-14 w-20 shrink-0 place-items-center rounded bg-blue-700 text-white">
                      <Newspaper className="h-6 w-6" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm leading-snug text-slate-950 dark:text-white">
                      <b>{entry.item.title}</b>
                    </span>
                    <span className="mt-1 block truncate text-[11px] font-bold text-blue-700 dark:text-blue-400">
                      {entry.item.source} ·{" "}
                      <time dateTime={entry.item.publishedAt}>
                        {new Date(entry.item.publishedAt).toLocaleString(undefined, {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                    </span>
                  </span>
                </button>
              ) : entry.event.kind === "collaboration" ? (
                <div
                  key={entry.id}
                  className={`rounded-lg border px-3 py-3 ${entry.event.is_read ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950" : "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-slate-900"}`}
                >
                  <Link
                    to="/u/$username"
                    params={{ username: entry.event.profile.username }}
                    onClick={() => {
                      if (!entry.event.is_read) read.mutate([entry.event]);
                    }}
                    className="flex items-center gap-3 text-left no-underline"
                  >
                    <UserAvatar profile={entry.event.profile} size={42} />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm leading-snug text-slate-950 dark:text-white">
                        <b>
                          {entry.event.profile.display_name || "@" + entry.event.profile.username}
                        </b>{" "}
                        {descriptions[entry.event.kind]}
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                        @{entry.event.profile.username} ·{" "}
                        {new Date(entry.event.created_at).toLocaleString()}
                      </span>
                    </span>
                  </Link>
                  <div className="mt-3 flex gap-2 pl-[54px]">
                    <button
                      type="button"
                      onClick={() => void respondToCollaboration(entry.event, true)}
                      className="min-h-9 rounded-lg bg-blue-700 px-4 text-xs font-extrabold text-white"
                    >
                      ACCEPT
                    </button>
                    <button
                      type="button"
                      onClick={() => void respondToCollaboration(entry.event, false)}
                      className="min-h-9 rounded-lg border border-slate-300 px-4 text-xs font-extrabold text-current dark:border-slate-700"
                    >
                      DECLINE
                    </button>
                  </div>
                </div>
              ) : (
                <Link
                  key={entry.id}
                  to="/u/$username"
                  params={{ username: entry.event.profile.username }}
                  aria-label={`Open notification from @${entry.event.profile.username}`}
                  onClick={() => {
                    if (!entry.event.is_read) read.mutate([entry.event]);
                  }}
                  className={`flex min-h-[76px] w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left no-underline transition-colors hover:border-blue-500 ${entry.event.is_read ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950" : "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-slate-900"}`}
                >
                  <UserAvatar profile={entry.event.profile} size={42} />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm leading-snug text-slate-950 dark:text-white">
                      <b>
                        {entry.event.profile.display_name || "@" + entry.event.profile.username}
                      </b>{" "}
                      {descriptions[entry.event.kind] ?? "interacted with you"}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>@{entry.event.profile.username}</span>
                      <span>•</span>
                      <time dateTime={entry.event.created_at}>
                        {new Date(entry.event.created_at).toLocaleString(undefined, {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                      {entry.event.post_id && (
                        <>
                          <span>•</span>
                          <span>Post activity</span>
                        </>
                      )}
                    </span>
                  </span>
                  {!entry.event.is_read && (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600"
                      aria-label="Unread"
                    />
                  )}
                </Link>
              ),
            )}
          </section>
        ))}

        {!grouped.length && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-12 text-center dark:border-slate-800 dark:bg-slate-950">
            <Bell className="mx-auto mb-3 h-10 w-10 text-blue-600" />
            <h2 className="font-bold">
              {filter === "unread" ? "You are all caught up" : "No notifications yet"}
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Likes, comments, messages, followers, story activity and news alerts will appear here.
            </p>
          </div>
        )}
      </div>

      <nav
        aria-label="Notification actions"
        className="fixed inset-x-0 bottom-0 z-[1300] border-t-2 border-blue-900 bg-blue-700 pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-4px_14px_rgba(0,0,0,0.18)]"
      >
        <div className="mx-auto flex min-h-[64px] w-full max-w-[720px] items-center gap-2 overflow-x-auto px-3 py-2">
          <button
            type="button"
            disabled={!unread.length || read.isPending}
            onClick={markAllRead}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold disabled:opacity-40"
          >
            <CheckCheck className="h-4 w-4" /> MARK ALL READ
          </button>
          <button
            type="button"
            disabled={!totalCount}
            onClick={clearAll}
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" /> CLEAR ALL
          </button>
          <button
            type="button"
            disabled={isFetching}
            onClick={() =>
              void refreshAll().catch(() => toast.error("Could not refresh notifications."))
            }
            className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/50 bg-blue-800 px-3 text-xs font-extrabold disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> REFRESH
          </button>
        </div>
      </nav>
    </section>
  );
}
