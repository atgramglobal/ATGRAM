import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/atfun";
import { UserAvatar } from "./UserAvatar";
import { Button } from "./ui/button";

/** Incoming follow requests for the signed-in owner of a private account. */
export function FollowRequests({ meId }: { meId: string }) {
  const qc = useQueryClient();
  const { data, isError, refetch } = useQuery({
    queryKey: ["follow-requests", meId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follow_requests")
        .select("requester_id, profiles!follow_requests_requester_id_fkey(*)")
        .eq("target_id", meId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).flatMap((r) => (r.profiles ? [r.profiles as unknown as Profile] : []));
    },
  });
  const act = useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) => {
      const { error } = accept
        ? await supabase.rpc("accept_follow_request", { _requester: id })
        : await supabase
            .from("follow_requests")
            .delete()
            .eq("requester_id", id)
            .eq("target_id", meId);
      if (error) throw error;
    },
    onSuccess: (_, v) => {
      toast.success(v.accept ? "Request approved" : "Request declined");
      qc.invalidateQueries({ queryKey: ["follow-requests", meId] });
      qc.invalidateQueries({ queryKey: ["notifications", meId] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["people"] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isError)
    return (
      <div role="alert">
        <p>Couldn’t load follow requests.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  if (!data?.length) return null;
  return (
    <section className="rounded-3xl border-2 border-ink bg-card p-4 shadow-pop">
      <h2 className="mb-3 font-extrabold">Follow requests ({data.length})</h2>
      <div className="space-y-2">
        {data.map((p) => (
          <div key={p.id} className="flex items-center gap-3">
            <Link
              to="/u/$username"
              params={{ username: p.username }}
              className="flex flex-1 items-center gap-3"
            >
              <UserAvatar profile={p} size={40} />
              <span className="font-bold">{p.username}</span>
            </Link>
            <Button
              size="sm"
              variant="pop"
              disabled={act.isPending}
              onClick={() => act.mutate({ id: p.id, accept: true })}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="popOutline"
              disabled={act.isPending}
              onClick={() => act.mutate({ id: p.id, accept: false })}
            >
              Decline
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
