import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/atgram";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { UserAvatar } from "./UserAvatar";

export function PeopleListDialog({ profileId, kind, onClose }: { profileId: string; kind: "followers" | "following" | null; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["people", kind, profileId],
    enabled: !!kind,
    queryFn: async () => {
      const col = kind === "followers" ? "following_id" : "follower_id";
      const other = kind === "followers" ? "follower_id" : "following_id";
      const { data: rows, error } = await supabase.from("follows").select(other).eq(col, profileId).limit(500);
      if (error) throw error;
      const ids = (rows ?? []).map((r) => (r as Record<string, string>)[other]!);
      if (!ids.length) return [];
      const { data: people } = await supabase.from("profiles").select("*").in("id", ids);
      return (people ?? []) as Profile[];
    },
  });
  return (
    <Dialog open={!!kind} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="capitalize">{kind}</DialogTitle></DialogHeader>
        {isLoading && <div className="h-16 animate-pulse rounded-xl bg-muted" />}
        {data?.length === 0 && <p className="text-sm text-muted-foreground">No one yet.</p>}
        {data?.map((p) => (
          <Link key={p.id} to="/u/$username" params={{ username: p.username }} onClick={onClose} className="flex items-center gap-3 rounded-xl p-2 hover:bg-accent">
            <UserAvatar profile={p} size={44} />
            <div><p className="font-bold">{p.username}</p><p className="text-sm text-muted-foreground">{p.display_name}</p></div>
          </Link>
        ))}
      </DialogContent>
    </Dialog>
  );
}
