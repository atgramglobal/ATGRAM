import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { altTextInput } from "./alt-text-schema";

export const generateAltText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(altTextInput)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("reserve_alt_text_request");
    if (error) return { text: null, error: error.message };
    const { describePhoto } = await import("./alt-text.server");
    return describePhoto(getRequest(), data.image);
  });
