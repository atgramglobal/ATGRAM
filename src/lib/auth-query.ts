import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AUTH_FRESH_MS } from "./performance";

export const authUserQuery = queryOptions({
  queryKey: ["auth-user"],
  staleTime: AUTH_FRESH_MS,
  retry: false,
  queryFn: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  },
});
