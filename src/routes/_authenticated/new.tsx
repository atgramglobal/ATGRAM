import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia } from "@/lib/atgram";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/new")({
  head: () => ({ meta: [{ title: "New post — ATGRAM" }, { name: "description", content: "Share a photo on ATGRAM." }] }),
  component: NewPost,
});

function NewPost() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!file) return;
    setBusy(true);
    try {
      const path = await uploadMedia(userId, file);
      const { error } = await supabase.from("posts").insert({ user_id: userId, image_url: path, caption: caption.trim() || null });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["posts"] });
      toast.success("Posted!");
      navigate({ to: "/feed" });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">New post</h1>
      <label className="flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-ink bg-accent">
        {preview ? (
          <img src={preview} alt="Preview" className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-accent-foreground">
            <ImagePlus className="h-12 w-12" />
            <span className="font-bold">Tap to choose a photo</span>
          </div>
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 10 * 1024 * 1024) { toast.error("Max 10MB"); return; }
            setFile(f);
            setPreview(URL.createObjectURL(f));
          }}
        />
      </label>
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Write a caption…"
        maxLength={2200}
        rows={3}
        className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
      />
      <Button variant="pop" className="h-12 w-full text-base" disabled={!file || busy} onClick={submit}>
        {busy ? "Sharing…" : "Share"}
      </Button>
    </div>
  );
}
