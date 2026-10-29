import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, useMe } from "@/lib/atgram";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Edit profile — ATGRAM" }, { name: "description", content: "Edit your ATGRAM profile." }, { property: "og:title", content: "Edit profile — ATGRAM" }, { property: "og:description", content: "Edit your ATGRAM profile." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Settings,
});

const inputCls = "w-full rounded-xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary";

function Settings() {
  const { userId } = Route.useRouteContext();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!me) return;
    setUsername(me.username);
    setDisplayName(me.display_name ?? "");
    setBio(me.bio ?? "");
  }, [me]);

  async function changeAvatar(file: File) {
    try {
      const path = await uploadMedia(userId, file);
      const { error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId);
      if (error) throw error;
      qc.invalidateQueries();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(clean)) { toast.error("Username: 3–20 letters, numbers or _"); return; }
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ username: clean, display_name: displayName.trim() || null, bio: bio.trim() || null }).eq("id", userId);
    setBusy(false);
    if (error) { toast.error(error.code === "23505" ? "That username is taken" : error.message); return; }
    await qc.invalidateQueries();
    toast.success("Profile saved");
    navigate({ to: "/u/$username", params: { username: clean } });
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <h1 className="text-3xl font-extrabold">Edit profile</h1>
      <label className="flex cursor-pointer items-center gap-4">
        <UserAvatar profile={me} size={72} ring />
        <span className="font-bold text-primary">Change photo</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && changeAvatar(e.target.files[0])} />
      </label>
      <input className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" />
      <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Name" maxLength={50} />
      <textarea className={inputCls} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" rows={3} maxLength={160} />
      <Button variant="pop" className="h-12 w-full" disabled={busy}>Save</Button>
    </form>
  );
}
