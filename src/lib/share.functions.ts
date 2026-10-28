import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const getPublicShare = createServerFn({ method: "GET" }).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ data }) => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("Public sharing is unavailable.");
  const client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization"); headers.set("apikey", key); return fetch(input, { ...init, headers }); } } });
  const { data: rows, error } = await client.rpc("public_share_lookup", { share_id: data.id });
  if (error) throw new Error("Public sharing is unavailable.");
  const request = getRequest();
  const requestUrl = new URL(request.url);
  const sandboxHost = requestUrl.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
  const origin = sandboxHost ? `https://${sandboxHost}` : requestUrl.origin;
  return { share: rows?.[0] ?? null, image: origin.startsWith("https://") ? `${origin}/atgram-share.jpg` : null };
});