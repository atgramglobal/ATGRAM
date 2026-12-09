import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, useIsStaff, useMediaUrl } from "@/lib/atfun";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — ATFUN" },
      { name: "description", content: "ATFUN moderation and platform administration." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin — ATFUN" },
      { property: "og:description", content: "ATFUN moderation and platform administration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

type Stats = {
  accounts: number;
  new_accounts_7d: number;
  posts: number;
  posts_7d: number;
  open_post_reports: number;
  open_account_reports: number;
  suspended: number;
};

function useAudit() {
  const { userId } = Route.useRouteContext();
  return (action: string, target: string, details?: string) =>
    supabase
      .from("admin_audit_log")
      .insert({ actor_id: userId, action, target, details: details ?? null });
}

function Admin() {
  const { userId } = Route.useRouteContext();
  const { data: isStaff, isLoading } = useIsStaff(userId);
  if (isLoading) return <div className="h-40 animate-pulse rounded-3xl bg-muted" />;
  if (!isStaff)
    return (
      <p className="py-10 text-center text-muted-foreground">You don't have access to this page.</p>
    );

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Admin</h1>
      <Tabs defaultValue="overview">
        <TabsList className="flex w-full flex-wrap justify-start">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="posts">Post reports</TabsTrigger>
          <TabsTrigger value="accounts">Account reports</TabsTrigger>
          <TabsTrigger value="restricted">Restricted</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <Overview />
        </TabsContent>
        <TabsContent value="posts">
          <PostReports />
        </TabsContent>
        <TabsContent value="accounts">
          <AccountReports />
        </TabsContent>
        <TabsContent value="restricted">
          <Restricted />
        </TabsContent>
        <TabsContent value="audit">
          <Audit />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Overview() {
  const { data, error } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_stats");
      if (error) throw error;
      return data as unknown as Stats;
    },
  });
  if (error) return <p className="text-destructive">{(error as Error).message}</p>;
  if (!data) return <div className="h-32 animate-pulse rounded-3xl bg-muted" />;
  const items: [string, number][] = [
    ["Accounts", data.accounts],
    ["New accounts (7 days)", data.new_accounts_7d],
    ["Posts", data.posts],
    ["Posts (7 days)", data.posts_7d],
    ["Open post reports", data.open_post_reports],
    ["Open account reports", data.open_account_reports],
    ["Restricted accounts", data.suspended],
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {items.map(([label, n]) => (
          <div key={label} className="rounded-2xl border-2 border-ink bg-card p-4 shadow-pop">
            <p className="font-display text-3xl font-extrabold">{n}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Numbers are counted live from the database. Payments, subscriptions and AI usage will appear
        here once those features are switched on.
      </p>
    </div>
  );
}

function ReportThumb({ path }: { path: string }) {
  const { data } = useMediaUrl(path);
  return (
    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
      {data && <img src={data} alt="Reported post" className="h-full w-full object-cover" />}
    </div>
  );
}

function PostReports() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const audit = useAudit();
  const { data } = useQuery({
    queryKey: ["admin", "post-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reports")
        .select("*, posts(id, image_url, caption, user_id, profiles(username))")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const act = useMutation({
    mutationFn: async ({ id, postId, remove }: { id: string; postId: string; remove: boolean }) => {
      if (remove) {
        const { error } = await supabase.from("posts").delete().eq("id", postId);
        if (error) throw error;
        await audit("remove_post", postId);
      } else {
        const { error } = await supabase
          .from("reports")
          .update({
            status: "dismissed",
            resolved_by: userId,
            resolved_at: new Date().toISOString(),
          })
          .eq("id", id);
        if (error) throw error;
        await audit("dismiss_post_report", id);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["posts"] });
      toast.success("Done");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!data) return <div className="h-32 animate-pulse rounded-3xl bg-muted" />;
  if (data.length === 0)
    return <p className="py-8 text-center text-muted-foreground">No open post reports. 🎉</p>;
  return (
    <div className="space-y-3">
      {data.map((r) => (
        <div key={r.id} className="flex gap-3 rounded-2xl border-2 border-ink bg-card p-3">
          {r.posts?.image_url && <ReportThumb path={r.posts.image_url} />}
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p>
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                {r.category}
              </span>{" "}
              · {timeAgo(r.created_at)}
            </p>
            <p className="break-words">{r.reason}</p>
            {r.posts && !r.posts.image_url && (
              <p className="whitespace-pre-wrap break-words">{r.posts.caption}</p>
            )}
            {r.posts?.profiles && (
              <p className="text-muted-foreground">
                by{" "}
                <Link
                  to="/u/$username"
                  params={{ username: r.posts.profiles.username }}
                  className="font-semibold"
                >
                  @{r.posts.profiles.username}
                </Link>
              </p>
            )}
            <div className="flex gap-2 pt-1">
              <Button
                size="sm"
                variant="destructive"
                disabled={act.isPending}
                onClick={() =>
                  confirm("Remove this post?") &&
                  act.mutate({ id: r.id, postId: r.post_id, remove: true })
                }
              >
                Remove post
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={act.isPending}
                onClick={() => act.mutate({ id: r.id, postId: r.post_id, remove: false })}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AccountReports() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const audit = useAudit();
  const { data } = useQuery({
    queryKey: ["admin", "account-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("account_reports")
        .select("*, reported:profiles!account_reports_reported_id_fkey(id, username)")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const act = useMutation({
    mutationFn: async ({
      id,
      reportedId,
      days,
    }: {
      id: string;
      reportedId: string;
      days: number | null | "dismiss";
    }) => {
      const now = new Date().toISOString();
      if (days !== "dismiss") {
        const reason = prompt("Reason shown to the user:", "Violation of community guidelines");
        if (!reason) return;
        const until = days === null ? null : new Date(Date.now() + days * 86400000).toISOString();
        const { error } = await supabase
          .from("account_restrictions")
          .upsert({ user_id: reportedId, reason, until, created_by: userId });
        if (error) throw error;
        await audit(
          "restrict_account",
          reportedId,
          `${days === null ? "indefinite" : `${days}d`}: ${reason}`,
        );
      } else {
        await audit("dismiss_account_report", id);
      }
      const { error } = await supabase
        .from("account_reports")
        .update({
          status: days === "dismiss" ? "dismissed" : "actioned",
          resolved_by: userId,
          resolved_at: now,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Done");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!data) return <div className="h-32 animate-pulse rounded-3xl bg-muted" />;
  if (data.length === 0)
    return <p className="py-8 text-center text-muted-foreground">No open account reports. 🎉</p>;
  return (
    <div className="space-y-3">
      {data.map((r) => (
        <div key={r.id} className="space-y-1 rounded-2xl border-2 border-ink bg-card p-3 text-sm">
          <p>
            {r.reported && (
              <Link
                to="/u/$username"
                params={{ username: r.reported.username }}
                className="font-bold"
              >
                @{r.reported.username}
              </Link>
            )}{" "}
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
              {r.category}
            </span>{" "}
            · {timeAgo(r.created_at)}
          </p>
          <p className="break-words">{r.reason}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={act.isPending}
              onClick={() => act.mutate({ id: r.id, reportedId: r.reported_id, days: 7 })}
            >
              Restrict 7 days
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={act.isPending}
              onClick={() => act.mutate({ id: r.id, reportedId: r.reported_id, days: null })}
            >
              Suspend
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={act.isPending}
              onClick={() => act.mutate({ id: r.id, reportedId: r.reported_id, days: "dismiss" })}
            >
              Dismiss
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Restricted() {
  const qc = useQueryClient();
  const audit = useAudit();
  const { data } = useQuery({
    queryKey: ["admin", "restricted"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("account_restrictions")
        .select("*, profiles(username)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  async function lift(id: string) {
    const { error } = await supabase.from("account_restrictions").delete().eq("user_id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await audit("lift_restriction", id);
    qc.invalidateQueries({ queryKey: ["admin"] });
  }
  if (!data) return <div className="h-32 animate-pulse rounded-3xl bg-muted" />;
  if (data.length === 0)
    return <p className="py-8 text-center text-muted-foreground">No restricted accounts.</p>;
  return (
    <div className="space-y-3">
      {data.map((r) => (
        <div
          key={r.user_id}
          className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-card p-3 text-sm"
        >
          <div className="flex-1">
            <p className="font-bold">@{r.profiles?.username}</p>
            <p className="text-muted-foreground">
              {r.reason} ·{" "}
              {r.until ? `until ${new Date(r.until).toLocaleDateString()}` : "indefinite"}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => lift(r.user_id)}>
            Lift
          </Button>
        </div>
      ))}
    </div>
  );
}

function Audit() {
  const { data } = useQuery({
    queryKey: ["admin", "audit"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
  if (!data) return <div className="h-32 animate-pulse rounded-3xl bg-muted" />;
  if (data.length === 0)
    return <p className="py-8 text-center text-muted-foreground">No admin actions yet.</p>;
  return (
    <ul className="divide-y divide-border rounded-2xl border-2 border-ink bg-card text-sm">
      {data.map((a) => (
        <li key={a.id} className="p-3">
          <span className="font-semibold">{a.action.replace(/_/g, " ")}</span>{" "}
          <span className="text-muted-foreground">· {timeAgo(a.created_at)}</span>
          {a.details && <p className="text-muted-foreground">{a.details}</p>}
        </li>
      ))}
    </ul>
  );
}
