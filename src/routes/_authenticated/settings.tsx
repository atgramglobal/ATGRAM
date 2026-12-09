import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, useMe } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { preparePhoto } from "@/lib/photo";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { SubProfilesManager } from "@/components/SubProfilesManager";
import { saveTheme, useSyncedTheme, type Theme } from "@/components/ThemeToggle";
import { useBlockedIds, useMutedIds } from "@/lib/atfun";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — ATFUN" },
      { name: "description", content: "Manage your ATFUN account, privacy and app preferences." },
    ],
  }),
  component: Settings,
});

const inputCls =
  "w-full rounded-xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary";
const categories = [
  { id: "appearance", icon: "🎨", title: "APPEARANCE", description: "Theme and display" },
  { id: "account", icon: "👤", title: "ACCOUNT", description: "Profile and account" },
  { id: "backup", icon: "💾", title: "BACKUP AND RESTORE", description: "Protect your data" },
  {
    id: "notifications",
    icon: "🔔",
    title: "NOTIFICATIONS SETTINGS",
    description: "Manage alerts",
  },
  { id: "quick", icon: "⚡", title: "QUICK ACTIONS", description: "Useful app shortcuts" },
  {
    id: "privacy",
    icon: "🛡️",
    title: "ACCOUNT AND SAFETY",
    description: "Privacy and safety controls",
  },
  { id: "accessibility", icon: "♿", title: "ACCESSIBILITY", description: "Reading and motion" },
  { id: "wellbeing", icon: "🌿", title: "DIGITAL WELL-BEING", description: "Healthy app habits" },
  {
    id: "more",
    icon: "🧰",
    title: "ATFUN TOOLS AND SERVICES",
    description: "Additional app tools",
  },
] as const;
type Category = (typeof categories)[number]["id"] | "profile" | null;
type Preferences = {
  textScale: "small" | "normal" | "large";
  highContrast: boolean;
  underlineLinks: boolean;
  reduceMotion: boolean;
  dataSaver: boolean;
  notifications: Record<string, boolean>;
};
const defaultPreferences: Preferences = {
  textScale: "normal",
  highContrast: false,
  underlineLinks: false,
  reduceMotion: false,
  dataSaver: false,
  notifications: { likes: true, comments: true, replies: true, followers: true, stories: true },
};

function Settings() {
  const { userId } = Route.useRouteContext();
  const { data: me, isLoading, isError, refetch } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: blockedIds = new Set<string>(), isLoading: blocksLoading } = useBlockedIds(userId);
  const { data: mutedIds = new Set<string>(), isLoading: mutesLoading } = useMutedIds(userId);
  const blockedList = useQuery({
    queryKey: ["settings-blocked-profiles", userId, [...blockedIds]],
    enabled: blockedIds.size > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name")
        .in("id", [...blockedIds]);
      if (error) throw error;
      return data ?? [];
    },
  });
  const mutedList = useQuery({
    queryKey: ["settings-muted-profiles", userId, [...mutedIds]],
    enabled: mutedIds.size > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name")
        .in("id", [...mutedIds]);
      if (error) throw error;
      return data ?? [];
    },
  });
  const [category, setCategory] = useState<Category>(null);
  const [prefs, setPrefs] = useState<Preferences>(defaultPreferences);
  const [theme, setTheme] = useState<Theme>("dark");
  const [busy, setBusy] = useState(false);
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

  useSyncedTheme(me?.theme_preference);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`atfun_settings_v1_${userId}`);
      if (saved)
        setPrefs({
          ...defaultPreferences,
          ...JSON.parse(saved),
          notifications: {
            ...defaultPreferences.notifications,
            ...(JSON.parse(saved).notifications || {}),
          },
        });
      const privacy = localStorage.getItem("atfun_privacy_controls_" + userId);
      if (privacy) setSecurityPrefs((current) => ({ ...current, ...JSON.parse(privacy) }));
      const youth = localStorage.getItem("atfun_youth_safety_checklist_" + userId);
      if (youth) setYouthChecks(JSON.parse(youth));
      const current = localStorage.getItem("atfun-theme");
      if (current === "dark" || current === "light" || current === "system") setTheme(current);
    } catch {
      toast.error("Some saved settings could not be loaded.");
    }
  }, [userId]);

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

  function updateSecurityPrefs(patch: Partial<typeof securityPrefs>) {
    setSecurityPrefs((current) => {
      const next = { ...current, ...patch };
      try {
        localStorage.setItem("atfun_privacy_controls_" + userId, JSON.stringify(next));
      } catch {
        toast.error("Could not save privacy preferences on this device.");
      }
      return next;
    });
  }

  function updateYouthCheck(key: string, checked: boolean) {
    setYouthChecks((current) => {
      const next = { ...current, [key]: checked };
      try {
        localStorage.setItem("atfun_youth_safety_checklist_" + userId, JSON.stringify(next));
      } catch {
        toast.error("Could not save your safety checklist.");
      }
      return next;
    });
  }

  async function changePassword() {
    if (newPassword.length < 8) {
      toast.error("Use at least 8 characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user?.email)
        throw new Error("Could not verify the signed-in account.");
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: authData.user.email,
        password: currentPassword,
      });
      if (verifyError) throw new Error("Current password is incorrect.");
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated successfully.");
    } catch (error) {
      toast.error((error as Error).message || "Could not update your password.");
    } finally {
      setPasswordBusy(false);
    }
  }

  async function removeRelationship(table: "blocks" | "mutes", id: string) {
    const isBlock = table === "blocks";
    const { error } = isBlock
      ? await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", id)
      : await supabase.from("mutes").delete().eq("muter_id", userId).eq("muted_id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: [isBlock ? "blocks" : "mutes", userId] }),
      qc.invalidateQueries({ queryKey: ["settings-blocked-profiles", userId] }),
      qc.invalidateQueries({ queryKey: ["settings-muted-profiles", userId] }),
      qc.invalidateQueries({ queryKey: ["posts"] }),
    ]);
    toast.success(isBlock ? "Account unblocked." : "Account unmuted.");
  }

  function updatePrefs(patch: Partial<Preferences>) {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      try {
        localStorage.setItem(`atfun_settings_v1_${userId}`, JSON.stringify(next));
      } catch {
        toast.error("Could not save this preference on this device.");
      }
      return next;
    });
  }

  async function changeTheme(next: Theme) {
    setTheme(next);
    try {
      await saveTheme(next, userId);
      qc.setQueryData(["me"], (previous: Record<string, unknown> | null | undefined) =>
        previous ? { ...previous, theme_preference: next } : previous,
      );
      toast.success("Appearance updated.");
    } catch {
      toast.error("Theme changed on this device, but could not be synced to your account.");
    }
  }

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

  async function saveProfile(e: React.FormEvent) {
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
    toast.success("Profile settings saved.");
    setCategory("account");
  }

  async function enableNotifications() {
    if (!("Notification" in window)) {
      toast.error("Browser notifications are not supported here.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      toast(
        permission === "granted"
          ? "Browser notifications enabled."
          : `Notification permission: ${permission}`,
      );
    } catch {
      toast.error("Could not request notification permission.");
    }
  }

  function sendTestNotification() {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      toast.error("Enable browser notifications first.");
      return;
    }
    new Notification("ATFUN", { body: "Your browser notifications are working." });
  }

  function exportSettings() {
    const payload = {
      format: "atfun-settings-v1",
      exportedAt: new Date().toISOString(),
      preferences: prefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "atfun-settings-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Settings backup downloaded.");
  }

  async function importSettings(file?: File) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (
        parsed.format !== "atfun-settings-v1" ||
        !parsed.preferences ||
        typeof parsed.preferences !== "object"
      )
        throw new Error("This is not a valid ATFUN settings backup.");
      const next = {
        ...defaultPreferences,
        ...parsed.preferences,
        notifications: {
          ...defaultPreferences.notifications,
          ...(parsed.preferences.notifications || {}),
        },
      };
      setPrefs(next);
      localStorage.setItem(`atfun_settings_v1_${userId}`, JSON.stringify(next));
      toast.success("Settings preferences restored.");
    } catch (error) {
      toast.error((error as Error).message || "Could not restore settings.");
    }
  }

  if (isLoading) return <LoadingFeedback retry={() => refetch()} />;
  if (isError || !me)
    return (
      <div role="alert" className="space-y-3">
        <p>Couldn’t load your settings.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );

  const pageTitle =
    category === "profile"
      ? "Edit profile"
      : (categories.find((item) => item.id === category)?.title ?? "Settings");
  const shellClass = `space-y-4 pb-8 ${prefs.textScale === "small" ? "text-sm" : prefs.textScale === "large" ? "text-lg" : ""} ${prefs.highContrast ? "contrast-more" : ""} ${prefs.reduceMotion ? "[&_*]:!animate-none [&_*]:!transition-none" : ""}`;
  const cardClass = "rounded-2xl border-2 border-ink/15 bg-card p-4 text-card-foreground";
  const settingButton =
    "min-h-11 rounded-xl border border-primary/50 bg-primary/10 px-3 py-2 text-sm font-bold hover:bg-primary/20";
  const toggle = (
    label: string,
    description: string,
    value: boolean,
    onChange: (value: boolean) => void,
  ) => (
    <div className="flex items-center justify-between gap-4 border-b border-ink/10 py-3 last:border-0">
      <span className="min-w-0">
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-muted-foreground">{description}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`h-8 w-14 shrink-0 rounded-full p-1 transition-colors ${value ? "bg-primary" : "bg-muted"}`}
      >
        <span
          className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${value ? "translate-x-6" : "translate-x-0"}`}
        />
      </button>
    </div>
  );

  return (
    <main className={shellClass}>
      <header className="flex items-center gap-3">
        {category && (
          <Button
            variant="outline"
            size="icon"
            aria-label="Back to Settings"
            onClick={() => setCategory(null)}
          >
            ←
          </Button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black">{pageTitle}</h1>
          {!category && (
            <p className="text-sm text-muted-foreground">
              Choose a setting to manage your ATFUN experience.
            </p>
          )}
        </div>
      </header>

      {!category && (
        <div className="grid grid-cols-2 gap-3">
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border border-emerald-800 bg-gradient-to-br from-emerald-400 to-emerald-700 p-3 text-center text-white shadow-[0_4px_0_#075b39] active:translate-y-0.5"
            >
              <span className="text-3xl" aria-hidden="true">
                {item.icon}
              </span>
              <b className="text-xs font-black leading-tight">{item.title}</b>
              <small className="text-[10px] text-emerald-50">{item.description}</small>
            </button>
          ))}
        </div>
      )}

      {category === "appearance" && (
        <section className={cardClass}>
          <p className="mb-4 text-sm text-muted-foreground">
            Choose how ATFUN looks on this device. Your theme is also synced to your signed-in
            account.
          </p>
          <h2 className="mb-2 font-extrabold">Display mode</h2>
          <div className="grid grid-cols-3 gap-2">
            {(["light", "dark", "system"] as Theme[]).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={theme === item}
                onClick={() => changeTheme(item)}
                className={`${settingButton} ${theme === item ? "bg-emerald-700 text-white" : ""}`}
              >
                {item === "light" ? "☀️ Light" : item === "dark" ? "🌙 Dark" : "📱 System"}
              </button>
            ))}
          </div>
          <h2 className="mb-2 mt-5 font-extrabold">Text size</h2>
          <div className="grid grid-cols-3 gap-2">
            {(["small", "normal", "large"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={prefs.textScale === item}
                onClick={() => updatePrefs({ textScale: item })}
                className={`${settingButton} ${prefs.textScale === item ? "bg-emerald-700 text-white" : ""}`}
              >
                {item === "normal" ? "Default" : item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          <div className="mt-4 divide-y divide-ink/10">
            {toggle(
              "High contrast",
              "Stronger borders and brighter text.",
              prefs.highContrast,
              (v) => updatePrefs({ highContrast: v }),
            )}
            {toggle(
              "Underline links",
              "Make text links easier to recognise.",
              prefs.underlineLinks,
              (v) => updatePrefs({ underlineLinks: v }),
            )}
            {toggle("Reduce motion", "Reduce moving visual effects.", prefs.reduceMotion, (v) =>
              updatePrefs({ reduceMotion: v }),
            )}
          </div>
        </section>
      )}

      {category === "notifications" && (
        <section className={cardClass}>
          <h2 className="font-extrabold">Notification preferences</h2>
          <p className="mb-2 text-sm text-muted-foreground">
            Choose which activity categories you want to keep enabled on this device.
          </p>
          {(
            [
              ["likes", "Post likes"],
              ["comments", "Post comments"],
              ["replies", "Replies to your comments"],
              ["followers", "New followers"],
              ["stories", "Story reactions"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              {toggle(
                label,
                "Preference saved for this account on this device.",
                prefs.notifications[key] !== false,
                (v) => updatePrefs({ notifications: { ...prefs.notifications, [key]: v } }),
              )}
            </div>
          ))}
          <div className="mt-5 border-t border-ink/10 pt-4">
            <h2 className="font-extrabold">Browser notifications</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              Permission:{" "}
              {typeof Notification === "undefined" ? "Not supported" : Notification.permission}.
              Background push requires a configured push service.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={enableNotifications}>
                Enable browser notifications
              </Button>
              <Button type="button" variant="outline" onClick={sendTestNotification}>
                Send test
              </Button>
            </div>
          </div>
        </section>
      )}

      {category === "accessibility" && (
        <section className={cardClass}>
          <p className="mb-3 text-sm text-muted-foreground">Make ATFUN easier to read and use.</p>
          <h2 className="font-extrabold">Text size</h2>
          <div className="my-3 grid grid-cols-3 gap-2">
            {(["small", "normal", "large"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => updatePrefs({ textScale: item })}
                className={`${settingButton} ${prefs.textScale === item ? "bg-emerald-700 text-white" : ""}`}
              >
                {item === "normal" ? "Default" : item}
              </button>
            ))}
          </div>
          {toggle("High contrast", "Stronger borders and brighter text.", prefs.highContrast, (v) =>
            updatePrefs({ highContrast: v }),
          )}
          {toggle("Reduce motion", "Reduce moving visual effects.", prefs.reduceMotion, (v) =>
            updatePrefs({ reduceMotion: v }),
          )}
          {toggle("Underline links", "Make links easier to recognise.", prefs.underlineLinks, (v) =>
            updatePrefs({ underlineLinks: v }),
          )}
        </section>
      )}

      {category === "account" && (
        <section className={cardClass}>
          <div className="mb-4 flex items-center gap-3">
            <UserAvatar profile={me} size={56} ring />
            <div>
              <b className="block">{me.display_name || me.username}</b>
              <span className="text-sm text-muted-foreground">@{me.username}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" onClick={() => setCategory("profile")}>
              Edit profile
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate({ to: "/u/$username", params: { username: me.username } })}
            >
              View profile
            </Button>
          </div>
          <div className="mt-4">
            <SubProfilesManager userId={userId} />
          </div>
        </section>
      )}

      {category === "profile" && (
        <form onSubmit={saveProfile} className={cardClass}>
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
          <label className="mt-4 block cursor-pointer font-bold text-primary">
            {me.cover_url ? "Change cover photo" : "Add cover photo"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && changeImage(e.target.files[0], "cover_url")}
            />
          </label>
          <div className="mt-4 space-y-3">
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
          </div>
          <div className="mt-4 space-y-3">
            {toggle(
              "Private account",
              "Only approved followers can see your private posts.",
              isPrivate,
              setIsPrivate,
            )}
            {toggle(
              "Activity status",
              "Show when you are online. Turning it off also hides others' status.",
              showActivity,
              setShowActivity,
            )}
            <label className="block space-y-2">
              <span className="font-bold">Who can mention you?</span>
              <select
                aria-label="Who can mention you"
                className={inputCls}
                value={mentionPrivacy}
                onChange={(e) => setMentionPrivacy(e.target.value as typeof mentionPrivacy)}
              >
                <option value="everyone">Everyone</option>
                <option value="followers">People you follow</option>
                <option value="nobody">Nobody</option>
              </select>
            </label>
          </div>
          <Button type="submit" className="mt-5 h-12 w-full" disabled={busy}>
            {busy ? "Saving…" : "Save profile settings"}
          </Button>
        </form>
      )}

      {category === "privacy" && (
        <section className={cardClass}>
          <p className="mb-3 text-sm text-muted-foreground">
            Manage account security, privacy preferences and the people you have blocked or muted.
          </p>
          <div className="rounded-xl border border-ink/10 p-3">
            <h2 className="font-extrabold">Security checkup</h2>
            <p className="text-sm text-muted-foreground">
              Confirm your current password before choosing a new one.
            </p>
            <div className="mt-3 space-y-2">
              <input
                className={inputCls}
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
              />
              <input
                className={inputCls}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (at least 8 characters)"
              />
              <input
                className={inputCls}
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
              <Button
                className="w-full"
                type="button"
                disabled={passwordBusy || !currentPassword || !newPassword || !confirmPassword}
                onClick={() => void changePassword()}
              >
                {passwordBusy ? "Updating…" : "Update password"}
              </Button>
            </div>
            <div className="mt-4 border-t border-ink/10 pt-3">
              <b>Current sign-in</b>
              <p className="text-sm text-muted-foreground">
                Remote session revocation and suspicious-login alerts require additional server-side
                session controls.
              </p>
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <h2 className="font-extrabold">Privacy preferences</h2>
            <p className="text-sm text-muted-foreground">
              These additional preferences are saved privately on this device; server-side
              enforcement is not connected yet.
            </p>
            {toggle(
              "Show activity status",
              "Your profile-level activity status setting.",
              showActivity,
              (v) => setShowActivity(v),
            )}
            {toggle(
              "Read receipts",
              "Your preference for message read confirmations.",
              securityPrefs.readReceipts,
              (v) => updateSecurityPrefs({ readReceipts: v }),
            )}
            {toggle(
              "Allow message requests",
              "Your preference for requests from new people.",
              securityPrefs.messageRequests,
              (v) => updateSecurityPrefs({ messageRequests: v }),
            )}
            {toggle(
              "Profile discovery",
              "Your preference for appearing in search and discovery.",
              securityPrefs.profileDiscovery,
              (v) => updateSecurityPrefs({ profileDiscovery: v }),
            )}
            <Button type="button" className="mt-3 w-full" onClick={() => setCategory("profile")}>
              Manage account privacy
            </Button>
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <h2 className="font-extrabold">Blocked accounts ({blockedIds.size})</h2>
            <p className="text-sm text-muted-foreground">
              Unblock an account to allow its content to appear where permitted again.
            </p>
            {blocksLoading || blockedList.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading blocked accounts…</p>
            ) : blockedIds.size === 0 ? (
              <p className="text-sm text-muted-foreground">You have not blocked any accounts.</p>
            ) : (
              blockedList.data?.map((profile) => (
                <div
                  key={profile.id}
                  className="flex items-center justify-between gap-3 border-t border-ink/10 py-3"
                >
                  <div className="min-w-0">
                    <b className="block truncate">{profile.display_name || profile.username}</b>
                    <span className="text-sm text-muted-foreground">@{profile.username}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void removeRelationship("blocks", profile.id)}
                  >
                    Unblock
                  </Button>
                </div>
              ))
            )}
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <h2 className="font-extrabold">Muted accounts ({mutedIds.size})</h2>
            <p className="text-sm text-muted-foreground">
              Unmute accounts to show their posts in your Home feed again.
            </p>
            {mutesLoading || mutedList.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading muted accounts…</p>
            ) : mutedIds.size === 0 ? (
              <p className="text-sm text-muted-foreground">You have not muted any accounts.</p>
            ) : (
              mutedList.data?.map((profile) => (
                <div
                  key={profile.id}
                  className="flex items-center justify-between gap-3 border-t border-ink/10 py-3"
                >
                  <div className="min-w-0">
                    <b className="block truncate">{profile.display_name || profile.username}</b>
                    <span className="text-sm text-muted-foreground">@{profile.username}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void removeRelationship("mutes", profile.id)}
                  >
                    Unmute
                  </Button>
                </div>
              ))
            )}
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <h2 className="font-extrabold">Family & youth safety checklist</h2>
            <p className="mb-2 text-sm text-muted-foreground">
              A private checklist to help you make safer choices online. Your progress is saved on
              this device.
            </p>
            {[
              ["privacy", "Review who can see your profile and posts."],
              ["requests", "Only accept message and follow requests from people you know."],
              ["personal", "Never share passwords, verification codes or private contact details."],
              ["trusted", "Know how to contact a trusted person if something online feels unsafe."],
              ["report", "Block and report bullying, impersonation or inappropriate content."],
              ["breaks", "Take regular breaks and use quiet time when needed."],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-start gap-3 border-t border-ink/10 py-3 text-sm"
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={!!youthChecks[key]}
                  onChange={(e) => updateYouthCheck(key, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
            <p className="mt-2 text-xs text-muted-foreground">
              {Object.values(youthChecks).filter(Boolean).length} of 6 safety steps reviewed. This
              is guidance, not parental monitoring or emergency support.
            </p>
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <h2 className="font-extrabold">Reports and support</h2>
            <p className="text-sm text-muted-foreground">
              Find help and follow up on safety concerns.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate({
                    to: "/menu/$feature" as never,
                    params: { feature: "support" } as never,
                  })
                }
              >
                Customer Support
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate({ to: "/hidden" })}>
                Hidden posts
              </Button>
            </div>
          </div>
        </section>
      )}

      {category === "backup" && (
        <section className={cardClass}>
          <h2 className="font-extrabold">Backup and restore</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Export or restore your ATFUN display, accessibility and notification preferences. This
            settings file does not contain posts, messages, photos, passwords or other account
            content.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={exportSettings}>
              Export settings backup
            </Button>
            <label className={`${settingButton} inline-flex cursor-pointer items-center`}>
              Import settings backup
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => importSettings(e.target.files?.[0])}
              />
            </label>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Full account and media backup/restore requires a separate secure data migration
            workflow.
          </p>
        </section>
      )}

      {category === "quick" && (
        <section className={cardClass}>
          <p className="mb-3 text-sm text-muted-foreground">
            Shortcuts to frequently used ATFUN pages.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Home feed", to: "/" },
              { label: "Explore", to: "/explore" },
              { label: "Create post", to: "/new" },
              { label: "Inbox", to: "/inbox" },
              { label: "Notifications", to: "/notifications" },
              { label: "Saved posts", to: "/saved" },
            ].map((item) => (
              <Button
                key={item.to}
                type="button"
                variant="outline"
                onClick={() => navigate({ to: item.to as never })}
              >
                {item.label}
              </Button>
            ))}
          </div>
        </section>
      )}

      {category === "wellbeing" && (
        <section className={cardClass}>
          <h2 className="font-extrabold">Digital well-being</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Simple tools to help you take breaks and manage your time on ATFUN.
          </p>
          <div className="rounded-xl border border-ink/10 p-3">
            <b>Take a mindful break</b>
            <p className="text-sm text-muted-foreground">
              Pause notifications and step away from the screen when you need to focus. You can use
              your device's Focus or Do Not Disturb controls.
            </p>
          </div>
          {toggle(
            "Data Saver",
            "Reduce automatic loading of data-heavy media where supported.",
            prefs.dataSaver,
            (v) => updatePrefs({ dataSaver: v }),
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Data Saver preference is saved on this device. Full usage analytics and scheduled focus
            sessions are not connected yet.
          </p>
        </section>
      )}

      {category === "more" && (
        <section className={cardClass}>
          <p className="mb-3 text-sm text-muted-foreground">
            Open additional ATFUN tools and service areas.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate({ to: "/menu/$feature" as never, params: { feature: "offline" } as never })
              }
            >
              📥 Offline Center
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate({
                  to: "/menu/$feature" as never,
                  params: { feature: "language" } as never,
                })
              }
            >
              🌍 Language & Translation
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate({ to: "/menu/$feature" as never, params: { feature: "support" } as never })
              }
            >
              🛟 Help Center
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate({
                  to: "/menu/$feature" as never,
                  params: { feature: "world-data" } as never,
                })
              }
            >
              📊 World Data
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}
