import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Sparkles } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia } from "@/lib/atgram";
import { useSubProfiles } from "@/components/SubProfilesManager";
import { Button } from "@/components/ui/button";
import { generateAltText } from "@/lib/alt-text.functions";
import { photoDataUrl, preparePhoto } from "@/lib/photo";

export const Route = createFileRoute("/_authenticated/new")({
  head: () => ({ meta: [{ title: "New post — ATGRAM" }, { name: "description", content: "Share a photo or video on ATGRAM." }, { property: "og:title", content: "New post — ATGRAM" }, { property: "og:description", content: "Share a photo or video on ATGRAM." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  validateSearch: (s: Record<string, unknown>): { caption?: string } => (typeof s["caption"] === "string" ? { caption: s["caption"].slice(0, 2200) } : {}),
  component: NewPost,
});

function NewPost() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const search = Route.useSearch();
  const [caption, setCaption] = useState(search.caption ?? "");
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [describing, setDescribing] = useState(false);
  const [altText, setAltText] = useState("");
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const selection = useRef(0);
  const describe = useServerFn(generateAltText);
  const [postAs, setPostAs] = useState("");
  const { data: subs = [] } = useSubProfiles(userId);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function choosePhoto(chosen: File) {
    const version = ++selection.current;
    setPreparing(true);
    setFile(null);
    setPreview(null);
    setAltText("");
    setDescriptionError(null);
    if (chosen.type.startsWith("video/")) {
      setPreparing(false);
      if (chosen.size > 50 * 1024 * 1024) { toast.error("Videos must be 50 MB or smaller."); return; }
      setFile(chosen);
      setPreview(URL.createObjectURL(chosen));
      return;
    }
    try {
      const prepared = await preparePhoto(chosen);
      if (version !== selection.current) return;
      setFile(prepared);
      setPreview(URL.createObjectURL(prepared));
    } catch (error) { toast.error((error as Error).message); }
    finally { if (version === selection.current) setPreparing(false); }
  }

  async function describePhoto() {
    if (!file || describing) return;
    const version = selection.current;
    setDescribing(true);
    setDescriptionError(null);
    try {
      const result = await describe({ data: { image: await photoDataUrl(file) } });
      if (version !== selection.current) return;
      if (result.error) setDescriptionError(result.error);
      else if (result.text) setAltText(result.text);
    } catch (error) { if (version === selection.current) setDescriptionError((error as Error).message); }
    finally { setDescribing(false); }
  }

  async function submit() {
    if (!file) return;
    setBusy(true);
    try {
      const path = await uploadMedia(userId, file);
      const { error } = await supabase.from("posts").insert({ user_id: userId, image_url: path, caption: caption.trim() || null, alt_text: altText.trim() || null, sub_profile_id: postAs || null });
      if (error) {
        await supabase.storage.from("media").remove([path]);
        throw error;
      }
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
        {preview && file?.type.startsWith("video/") ? (
          <video src={preview} controls muted playsInline className="h-full w-full bg-muted object-contain" />
        ) : preview ? (
          <img src={preview} alt={altText || "Selected photo"} className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-accent-foreground">
            <ImagePlus className="h-12 w-12" />
            <span className="font-bold">{preparing ? "Preparing photo…" : "Tap to choose a photo or video"}</span>
          </div>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
          aria-label="Choose a photo or video"
          disabled={busy || describing || preparing}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            void choosePhoto(f);
            e.target.value = "";
          }}
        />
      </label>
      {subs.length > 0 && (
        <label className="block space-y-1">
          <span className="font-bold">Post as</span>
          <select value={postAs} onChange={(e) => setPostAs(e.target.value)} className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3">
            <option value="">My main profile</option>
            {subs.map((s) => <option key={s.id} value={s.id}>@{s.username}</option>)}
          </select>
        </label>
      )}
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Write a caption…"
        maxLength={2200}
        rows={3}
        className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
      />
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="photo-alt-text" className="font-bold">Photo description</label>
          <Button variant="outline" disabled={!file || file.type.startsWith("video/") || busy || describing || preparing} onClick={describePhoto}><Sparkles className="h-4 w-4" />{describing ? "Describing…" : "Generate with AI"}</Button>
        </div>
        <textarea id="photo-alt-text" value={altText} onChange={(e) => setAltText(e.target.value)} maxLength={1000} rows={3} disabled={describing || busy} className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary" />
        {describing && <p role="status" className="text-sm text-muted-foreground">Generating photo description…</p>}
        {descriptionError && <p role="alert" className="text-sm text-destructive">{descriptionError}</p>}
      </div>
      <Button variant="pop" className="h-12 w-full text-base" disabled={!file || busy || describing || preparing} onClick={submit}>
        {busy ? "Sharing…" : "Share"}
      </Button>
    </div>
  );
}
