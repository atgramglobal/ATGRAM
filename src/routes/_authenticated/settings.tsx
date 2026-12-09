import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, useMe } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { preparePhoto } from "@/lib/photo";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { SubProfilesManager } from "@/components/SubProfilesManager";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Edit profile — ATFUN" },
      { name: "description", content: "Edit your ATFUN profile." },
      { property: "og:title", content: "Edit profile — ATFUN" },
      { property: "og:description", content: "Edit your ATFUN profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Settings,
});

const inputCls =
  "w-full rounded-xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary";

function Settings() {
  const { userId } = Route.useRouteContext();
  const { data: me, isLoading, isError, refetch } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [interests, setInterests] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [showActivity, setShowActivity] = useState(true);
  const [mentionPrivacy, setMentionPrivacy] = useState<"everyone" | "followers" | "nobody">(
    "everyone",
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!me) return;
    setUsername(me.username);
    setDisplayName(me.display_name ?? "");
    setBio(me.bio ?? "");
    setLocation(me.location ?? "");
    setWebsite(me.website ?? "");
    setInterests((me.interests ?? []).join(", "));
    setIsPrivate(!!me.is_private);
    setShowActivity(me.show_activity_status !== false);
    setMentionPrivacy(me.mention_privacy ?? "everyone");
  }, [me]);

  async function changeImage(file: File, field: "avatar_url" | "cover_url") {
    try {
      const path = await uploadMedia(userId, await preparePhoto(file));
      const { error } = await supabase
        .from("profiles")
        .update(field === "cover_url" ? { cover_url: path } : { avatar_url: path })
        .eq("id", userId);
      if (error) {
        await supabase.storage.from("media").remove([path]);
        throw error;
      }
      qc.invalidateQueries();
      toast.success(field === "cover_url" ? "Cover photo updated" : "Photo updated");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
      toast.error("Username: 3–20 letters, numbers or _");
      return;
    }
    const tags = [
      ...new Set(
        interests
          .split(",")
          .map((s) => s.trim().slice(0, 30))
          .filter(Boolean),
      ),
    ].slice(0, 10);
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        username: clean,
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
        interests: tags,
        is_private: isPrivate,
        show_activity_status: showActivity,
        mention_privacy: mentionPrivacy,
      })
      .eq("id", userId);
    setBusy(false);
    if (error) {
      toast.error(error.code === "23505" ? "That username is taken" : error.message);
      return;
    }
    await qc.invalidateQueries();
    toast.success("Profile saved");
    navigate({ to: "/u/$username", params: { username: clean } });
  }

  if (isLoading) return <LoadingFeedback retry={() => refetch()} />;
  if (isError || !me)
    return (
      <div role="alert">
        <p>Couldn’t load your profile settings.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );

  return (
    <form onSubmit={save} className="space-y-4">
      <h1 className="text-3xl font-extrabold">Edit profile</h1>
      <label className="flex cursor-pointer items-center gap-4">
        <UserAvatar profile={me} size={72} ring />
        <span className="font-bold text-primary">Change photo</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && changeImage(e.target.files[0], "avatar_url")}
        />
      </label>
      <label className="block cursor-pointer font-bold text-primary">
        {me?.cover_url ? "Change cover photo" : "Add cover photo"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && changeImage(e.target.files[0], "cover_url")}
        />
      </label>
      <input
        className={inputCls}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
      />
      <input
        className={inputCls}
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="Name"
        maxLength={50}
      />
      <textarea
        className={inputCls}
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        placeholder="Bio"
        rows={3}
        maxLength={160}
      />
      <input
        className={inputCls}
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="Location"
        maxLength={80}
      />
      <input
        className={inputCls}
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        placeholder="Website"
        maxLength={200}
      />
      <input
        className={inputCls}
        value={interests}
        onChange={(e) => setInterests(e.target.value)}
        placeholder="Interests, separated by commas"
      />
      <label className="flex items-center justify-between rounded-xl border-2 border-ink bg-card px-4 py-3">
        <span>
          <span className="font-bold">Private account</span>
          <span className="block text-sm text-muted-foreground">
            Only approved followers see your photos.
          </span>
        </span>
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
        />
      </label>
      <label className="flex items-center justify-between rounded-xl border-2 border-ink bg-card px-4 py-3">
        <span>
          <span className="font-bold">Activity status</span>
          <span className="block text-sm text-muted-foreground">
            Show a green dot when you're online. Turn it off and you won't see others' either.
          </span>
        </span>
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={showActivity}
          onChange={(e) => setShowActivity(e.target.checked)}
        />
      </label>
      <label className="block space-y-2 rounded-xl border-2 border-ink bg-card px-4 py-3">
        <span>
          <span className="font-bold">Who can mention you?</span>
          <span className="block text-sm text-muted-foreground">
            Control whose @mentions can create notifications for you.
          </span>
        </span>
        <select
          aria-label="Who can mention you"
          className={inputCls}
          value={mentionPrivacy}
          onChange={(e) => setMentionPrivacy(e.target.value as "everyone" | "followers" | "nobody")}
        >
          <option value="everyone">Everyone</option>
          <option value="followers">People you follow</option>
          <option value="nobody">Nobody</option>
        </select>
      </label>
      <Button variant="pop" className="h-12 w-full" disabled={busy}>
        Save
      </Button>
      <SubProfilesManager userId={userId} />
    </form>
  );
}
