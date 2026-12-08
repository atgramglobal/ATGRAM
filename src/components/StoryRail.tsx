import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, useMediaUrl, type Profile } from "@/lib/atgram";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type Story = { id: string; user_id: string; media_path: string; media_type: "image" | "video"; caption: string | null; created_at: string; expires_at: string; profiles: Profile | null };

function StoryItem({ story, onOpen }: { story: Story; onOpen: () => void }) {
  return <button onClick={onOpen} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center" aria-label={`View story by @${story.profiles?.username ?? "member"}`}>
    <span className="rounded-full bg-gradient-to-tr from-fuchsia-500 via-orange-400 to-yellow-300 p-[3px]"><span className="block rounded-full bg-background p-[2px]"><UserAvatar profile={story.profiles ?? { id: story.user_id, username: "member", display_name: null, bio: null, avatar_url: null }} size={52} /></span></span>
    <span className="w-full truncate text-[11px] font-semibold">{story.profiles?.username ?? "member"}</span>
  </button>;
}

function StoryViewer({ story, onClose }: { story: Story | null; onClose: () => void }) {
  const { data: media } = useMediaUrl(story?.media_path);
  return <Dialog open={!!story} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className="h-[100dvh] w-screen max-w-none rounded-none border-0 bg-black p-0 text-white sm:rounded-none">
      <DialogTitle className="sr-only">ATFUN story</DialogTitle>
      {story && <div className="relative flex h-full w-full flex-col items-center justify-center">
        <div className="absolute left-4 right-4 top-5 z-10 h-1 overflow-hidden rounded-full bg-white/30"><div className="h-full w-full rounded-full bg-white" /></div>
        <Button variant="ghost" size="icon" className="absolute right-3 top-8 z-10 text-white" onClick={onClose} aria-label="Close story"><X /></Button>
        {story.profiles && <div className="absolute left-4 top-8 z-10 flex items-center gap-2"><UserAvatar profile={story.profiles} size={34} /><span className="font-bold">{story.profiles.username}</span></div>}
        {media && (story.media_type === "video" ? <video src={media} autoPlay controls playsInline className="max-h-full max-w-full object-contain" onEnded={onClose} /> : <img src={media} alt={story.caption || "Story"} className="max-h-full max-w-full object-contain" />)}
        {story.caption && <p className="absolute bottom-8 max-w-[90%] text-center text-base font-medium drop-shadow">{story.caption}</p>}
      </div>}
    </DialogContent>
  </Dialog>;
}

export function StoryRail({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<Story | null>(null);
  const [uploading, setUploading] = useState(false);
  const { data: stories = [], isLoading } = useQuery({
    queryKey: ["stories", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("stories").select("*, profiles!stories_user_id_fkey(*)").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as Story[];
    },
    refetchInterval: 60_000,
  });
  const owners = Array.from(new Map(stories.map((s) => [s.user_id, s])).values());
  async function addStory(file: File) {
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) { toast.error("Choose an image or video."); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error("Stories must be 50 MB or smaller."); return; }
    setUploading(true);
    let path: string | null = null;
    try {
      const extension = file.name.split(".").pop() || (file.type.startsWith("video/") ? "mp4" : "jpg");
      path = `${userId}/stories/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
      if (uploadError) throw uploadError;
      const { error } = await supabase.from("stories").insert({ user_id: userId, media_path: path, media_type: file.type.startsWith("video/") ? "video" : "image" });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["stories", userId] });
      toast.success("Story shared for 24 hours.");
    } catch (error) {
      if (path) await supabase.storage.from("media").remove([path]);
      toast.error((error as Error).message || "Could not share story.");
    } finally { setUploading(false); if (input.current) input.current.value = ""; }
  }
  return <section aria-label="Stories" className="mb-5">
    <div className="flex items-center gap-3 overflow-x-auto pb-2">
      <button onClick={() => input.current?.click()} disabled={uploading} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5" aria-label="Add a story">
        <span className="relative flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-dashed border-primary bg-accent"><Camera className="h-6 w-6" /><Plus className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-primary p-0.5 text-primary-foreground" /></span>
        <span className="text-[11px] font-semibold">{uploading ? "Uploading…" : "Your story"}</span>
      </button>
      <input ref={input} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" className="hidden" aria-label="Choose story media" disabled={uploading} onChange={(e) => { const file = e.target.files?.[0]; if (file) void addStory(file); }} />
      {owners.filter((s) => s.user_id !== userId).map((s) => <StoryItem key={s.user_id} story={s} onOpen={() => setSelected(s)} />)}
      {owners.filter((s) => s.user_id === userId).map((s) => <StoryItem key={s.user_id} story={s} onOpen={() => setSelected(s)} />)}
      {!isLoading && stories.length === 0 && <p className="self-center text-xs text-muted-foreground">Share a photo or video that disappears after 24 hours.</p>}
    </div>
    <StoryViewer story={selected} onClose={() => setSelected(null)} />
  </section>;
}
