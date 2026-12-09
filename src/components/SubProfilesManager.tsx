import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";

export const MAX_SUB_PROFILES = 4;

export function useSubProfiles(userId: string) {
  return useQuery({
    queryKey: ["sub-profiles", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sub_profiles")
        .select("*")
        .eq("owner_id", userId)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

export function SubProfilesManager({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: subs = [], isLoading } = useSubProfiles(userId);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");

  const add = useMutation({
    mutationFn: async () => {
      const clean = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(clean)) throw new Error("Username: 3–20 letters, numbers or _");
      const { error } = await supabase
        .from("sub_profiles")
        .insert({ owner_id: userId, username: clean, display_name: name.trim() || null });
      if (error) throw new Error(error.code === "23505" ? "That username is taken" : error.message);
    },
    onSuccess: () => {
      setUsername("");
      setName("");
      qc.invalidateQueries({ queryKey: ["sub-profiles", userId] });
      toast.success("Sub-profile created");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sub_profiles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sub-profiles", userId] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="space-y-3 rounded-xl border-2 border-ink bg-card p-4">
      <div>
        <h2 className="font-bold">Sub-profiles</h2>
        <p className="text-sm text-muted-foreground">
          Up to {MAX_SUB_PROFILES} extra profiles under this login. Choose one under "Post as" when
          posting.
        </p>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ul className="space-y-2">
          {subs.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-2 rounded-lg border-2 border-ink px-3 py-2"
            >
              <span className="font-bold">@{s.username}</span>
              {s.display_name && (
                <span className="truncate text-sm text-muted-foreground">{s.display_name}</span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="ml-auto"
                aria-label={`Delete @${s.username}`}
                disabled={remove.isPending}
                onClick={() => {
                  if (confirm(`Delete @${s.username}? Its posts move back to your main profile.`))
                    remove.mutate(s.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {subs.length < MAX_SUB_PROFILES && (
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            className="rounded-lg border-2 border-ink bg-background px-3 py-2"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Sub-profile username"
            aria-label="Sub-profile username"
          />
          <input
            className="rounded-lg border-2 border-ink bg-background px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (optional)"
            maxLength={50}
            aria-label="Sub-profile name"
          />
          <Button
            type="button"
            variant="pop"
            disabled={add.isPending || !username.trim()}
            onClick={() => add.mutate()}
          >
            Add
          </Button>
        </div>
      )}
    </section>
  );
}
