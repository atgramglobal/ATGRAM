import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { profilesFromRows, type Profile, useBlockedIds, useMutedIds } from "@/lib/atfun";
import { UserAvatar } from "./UserAvatar";
import { Button } from "./ui/button";

/** Real accounts you don't follow yet, newest created first. */
export function SuggestedPeople({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: blocked } = useBlockedIds(userId);
  const { data: muted } = useMutedIds(userId);
  const { data } = useQuery({
    queryKey: ["suggested", userId],
    queryFn: async () => {
      const [follows, requests, people] = await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id", userId),
        supabase.from("follow_requests").select("target_id").eq("requester_id", userId),
        supabase
          .from("profiles")
          .select("*")
          .neq("id", userId)
          .order("created_at", { ascending: false })
          .limit(40),
      ]);
      for (const result of [follows, requests, people]) if (result.error) throw result.error;
      const skip = new Set([
        ...(follows.data ?? []).map((f) => f.following_id),
        ...(requests.data ?? []).map((r) => r.target_id),
      ]);
      return profilesFromRows(people.data).filter((p) => !skip.has(p.id));
    },
  });
  const follow = useMutation({
    mutationFn: async (p: Profile) => {
      const { error } = p.is_private
        ? await supabase.from("follow_requests").insert({ requester_id: userId, target_id: p.id })
        : await supabase.from("follows").insert({ follower_id: userId, following_id: p.id });
      if (error) throw error;
      return p;
    },
    onSuccess: (p) => {
      toast.success(p.is_private ? "Follow request sent" : `Following @${p.username}`);
      qc.invalidateQueries({ queryKey: ["suggested"] });
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["people"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const list = (data ?? []).filter((p) => !blocked?.has(p.id) && !muted?.has(p.id)).slice(0, 6);
  if (!blocked || !muted) return null;
  if (!list.length) return null;
  return (
    <section className="py-2">
      <h2 className="mb-3 font-display text-lg font-extrabold">Suggested for you</h2>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {list.map((p) => (
          <div
            key={p.id}
            className="flex w-32 shrink-0 flex-col items-center gap-2 rounded-none border-2 border-ink p-3 text-center"
          >
            <Link
              to="/u/$username"
              params={{ username: p.username }}
              className="flex flex-col items-center gap-1"
            >
              <UserAvatar profile={p} size={56} ring />
              <span className="flex max-w-[7rem] items-center gap-1 truncate text-sm font-bold">
                {p.is_private && <Lock className="h-3 w-3 shrink-0" aria-label="Private" />}
                {p.username}
              </span>
            </Link>
            <Button
              size="sm"
              variant="pop"
              className="w-full"
              disabled={follow.isPending}
              onClick={() => follow.mutate(p)}
            >
              {p.is_private ? "Request" : "Follow"}
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
