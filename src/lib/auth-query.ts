import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AUTH_FRESH_MS } from "./performance";

export const authUserQuery = queryOptions({
  queryKey: ["auth-user"],
  staleTime: AUTH_FRESH_MS,
  retry: false,
  queryFn: async () => {
    // Read the persisted session locally. Calling getUser() here adds a network
    // round-trip during route transitions and can briefly report no user while
    // a just-completed sign-in is still settling.
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session?.user ?? null;
  },
});
