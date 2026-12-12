import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { authUserQuery } from "./auth-query";

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  is_private?: boolean;
  is_verified?: boolean;
  show_activity_status?: boolean;
  mention_privacy?: "everyone" | "followers" | "nobody";
  theme_preference?: string;
  cover_url?: string | null;
  location?: string | null;
  website?: string | null;
  interests?: string[];
  profile_links?: string[];
  social_accounts?: { platform: string; url: string }[];
  gender?: string | null;
};

export function useMe() {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const user = await qc.fetchQuery(authUserQuery);
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return (data as Profile | null) ?? null;
    },
  });
}

/** Image values are either external URLs or paths in the private "media" bucket. */
export function useMediaUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["media", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null;
      if (/^https?:\/\//.test(path)) return path;
      const { data } = await supabase.storage.from("media").createSignedUrl(path, 3600);
      return data?.signedUrl ?? null;
    },
  });
}

export async function uploadMedia(userId: string, file: File) {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
  };
  const ext = extensions[file.type];
  if (!ext) throw new Error("Choose a JPG, PNG, WebP photo or MP4, WebM, MOV video.");
  if (file.size > 50 * 1024 * 1024) throw new Error("Media files must be 50 MB or smaller.");
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/** IDs of people the current user has blocked. */
export function useBlockedIds(userId: string) {
  return useQuery({
    queryKey: ["blocks", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blocks")
        .select("blocked_id")
        .eq("blocker_id", userId);
      if (error) throw error;
      return new Set((data ?? []).map((b) => b.blocked_id));
    },
  });
}

/** IDs of people the current user has muted (their posts are hidden from the feed). */
export function useMutedIds(userId: string) {
  return useQuery({
    queryKey: ["mutes", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mutes")
        .select("muted_id")
        .eq("muter_id", userId);
      // Muting is an optional feature on older deployments. Its table has
      // not been provisioned in every Supabase project, so it must not block Home.
      const mutesTableMissing = error?.code === "42P01" || error?.code === "PGRST205";
      if (error && !mutesTableMissing) throw error;
      return new Set((data ?? []).map((m) => m.muted_id));
    },
  });
}

/** True when the current user is an admin or moderator (checked again by the database on every action). */
export function useIsStaff(userId: string) {
  return useQuery({
    queryKey: ["is-staff", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      return (data ?? []).some((r) => r.role === "admin" || r.role === "moderator");
    },
  });
}

/** The current user's active suspension, if any. */
export function useMyRestriction(userId: string) {
  return useQuery({
    queryKey: ["restriction", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase
        .from("account_restrictions")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      if (!data || (data.until && new Date(data.until) < new Date())) return null;
      return data;
    },
  });
}

export const REPORT_CATEGORIES = [
  ["harassment", "Harassment or bullying"],
  ["impersonation", "Impersonation"],
  ["spam", "Spam"],
  ["scam", "Scam or fraud"],
  ["abuse", "Hate or abusive content"],
  ["copyright", "Copyright"],
  ["privacy", "Privacy violation"],
  ["inappropriate", "Nudity or inappropriate material"],
  ["other", "Something else"],
] as const;
