import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Stamp the current user's activity now and every 2 minutes while the app is open. */
export function usePresenceHeartbeat(userId: string | undefined) {
  useEffect(() => {
    if (!userId) return;
    const beat = () => supabase.rpc("touch_activity").then(() => undefined);
    beat();
    const t = setInterval(beat, 2 * 60 * 1000);
    return () => clearInterval(t);
  }, [userId]);
}

/** True when the user is genuinely active (heartbeat < 5 min, activity status on, not blocked). */
export function useOnlineStatus(userId: string | undefined) {
  return useQuery({
    queryKey: ["online", userId],
    enabled: !!userId,
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_user_online", { _user: userId! });
      if (error) return false;
      return !!data;
    },
  });
}
