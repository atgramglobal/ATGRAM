import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export async function createPublicShareLink(input: {
  ownerId: string;
  kind: "post" | "profile";
  targetId: string;
  title: string;
  description: string;
}) {
  const { data, error } = await supabase
    .from("public_shares")
    .upsert(
      {
        owner_id: input.ownerId,
        kind: input.kind,
        target_id: input.targetId,
        title: input.title.slice(0, 200),
        description: input.description.slice(0, 1000),
      },
      { onConflict: "kind,target_id" },
    )
    .select("id")
    .single();
  if (error) throw error;
  return `${window.location.origin}/share/${data.id}`;
}

export async function publishShare(input: {
  ownerId: string;
  kind: "post" | "profile";
  targetId: string;
  title: string;
  description: string;
}) {
  let url: string;
  if (input.kind === "profile") {
    const { data, error } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", input.targetId)
      .maybeSingle();
    if (error) throw error;
    if (!data?.username) throw new Error("This ATFUN profile is no longer available.");
    url = `${window.location.origin}/u/${encodeURIComponent(data.username)}`;
  } else {
    if (
      !confirm(
        "Publish this title and description in a public link preview? Your private photo files will not be included.",
      )
    )
      return;
    url = await createPublicShareLink(input);
  }
  if (navigator.share) {
    try {
      await navigator.share({ title: input.title, text: input.description, url });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) throw e;
    }
  } else if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    toast.success("Profile link copied");
  } else {
    window.prompt("Copy this ATFUN profile link:", url);
  }
}

/** Fetch a media file (signed URL or external) as a File for native sharing/downloads. */
async function fetchAsFile(url: string, filename: string): Promise<File> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load the media file.");
  const blob = await res.blob();
  const ext = blob.type.split("/")[1]?.split(";")[0] || "jpg";
  return new File([blob], `${filename}.${ext}`, { type: blob.type });
}

/**
 * Universal share: tries the native OS share sheet with the actual media file
 * (WhatsApp, Gallery, Bluetooth, Files, Meta apps, email, etc.), falls back to
 * sharing the link, then to copying the link.
 */
export async function shareMedia(opts: {
  mediaUrl: string;
  filename: string;
  title: string;
  text?: string | undefined;
  link: string;
}) {
  try {
    const file = await fetchAsFile(opts.mediaUrl, opts.filename);
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: opts.title,
        ...(opts.text ? { text: opts.text } : {}),
      });
      return;
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return;
    // fall through to link sharing
  }
  if (navigator.share) {
    try {
      await navigator.share({
        title: opts.title,
        ...(opts.text ? { text: opts.text } : {}),
        url: opts.link,
      });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  await navigator.clipboard.writeText(opts.link);
  toast.success("Link copied — paste it anywhere to share");
}

/** Download a media file to the device (Gallery / Files / Downloads). */
export async function downloadMedia(mediaUrl: string, filename: string) {
  try {
    const file = await fetchAsFile(mediaUrl, filename);
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast.success("Saved to your device");
  } catch (e) {
    toast.error((e as Error).message);
  }
}
