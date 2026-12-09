import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "./atfun";

export type Activity = {
  event_id: string;
  kind: string;
  actor_id: string;
  post_id: string | null;
  created_at: string;
  profile: Pick<Profile, "id" | "username" | "avatar_url" | "display_name">;
  is_read: boolean;
};

export function notificationQuery(userId: string) {
  return queryOptions({
    queryKey: ["notifications", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("notification_activity");
      if (error) throw error;
      return (data ?? []) as unknown as Activity[];
    },
    staleTime: 15_000,
  });
}

export function useNotifications(userId: string) {
  return useQuery({
    ...notificationQuery(userId),
    enabled: Boolean(userId),
    refetchInterval: 60_000,
  });
}

export async function markActivityRead(userId: string, events: Activity[]) {
  if (!events.length) return;
  const { error } = await supabase.from("notification_reads").upsert(
    events.map((e) => ({
      user_id: userId,
      event_id: e.event_id,
      read_at: new Date().toISOString(),
    })),
    { onConflict: "user_id,event_id" },
  );
  if (error) throw error;
}
