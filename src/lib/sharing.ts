import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export async function publishShare(input: { ownerId: string; kind: "post" | "profile"; targetId: string; title: string; description: string }) {
  if (!confirm("Publish this title and description in a public link preview? Your private photo files will not be included.")) return;
  const { data, error } = await supabase.from("public_shares").upsert({ owner_id: input.ownerId, kind: input.kind, target_id: input.targetId, title: input.title.slice(0, 200), description: input.description.slice(0, 1000) }, { onConflict: "kind,target_id" }).select("id").single();
  if (error) throw error;
  const url = `${window.location.origin}/share/${data.id}`;
  if (navigator.share) {
    try { await navigator.share({ title: input.title, url }); } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) throw e; }
  } else { await navigator.clipboard.writeText(url); toast.success("Public link copied"); }
}