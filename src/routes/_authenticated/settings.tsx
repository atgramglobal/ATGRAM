import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadMedia, useMe, useBlockedIds, useMutedIds } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { preparePhoto } from "@/lib/photo";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { SubProfilesManager } from "@/components/SubProfilesManager";
import { saveTheme, useSyncedTheme, type Theme } from "@/components/ThemeToggle";

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: (search: Record<string, unknown>) => ({
    section: [
      "account",
      "profile",
      "appearance",
      "backup",
      "notifications",
      "quick",
      "privacy",
      "accessibility",
      "wellbeing",
      "more",
    ].includes(String(search.section))
      ? (String(search.section) as
          | "account"
          | "profile"
          | "appearance"
          | "backup"
          | "notifications"
          | "quick"
          | "privacy"
          | "accessibility"
          | "wellbeing"
          | "more")
      : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Settings — ATFUN" },
      { name: "description", content: "Manage your ATFUN account, privacy and app preferences." },
      { property: "og:title", content: "Settings — ATFUN" },
      {
        property: "og:description",
        content: "Manage your ATFUN account, privacy and app preferences.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
  const { section } = Route.useSearch();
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
  const [category, setCategory] = useState<Category>(section ?? null);
  useEffect(() => {
    setCategory(section ?? null);
  }, [section]);
  const [prefs, setPrefs] = useState<Preferences>(defaultPreferences);
  const [theme, setTheme] = useState<Theme>("dark");
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [interests, setInterests] = useState("");
  const [profileLinks, setProfileLinks] = useState<string[]>([]);
  const [socialAccounts, setSocialAccounts] = useState<{ platform: string; url: string }[]>([]);
  const [gender, setGender] = useState("");
  const [avatarDraft, setAvatarDraft] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarZoom, setAvatarZoom] = useState(1);
  const [isPrivate, setIsPrivate] = useState(false);
  const [showActivity, setShowActivity] = useState(true);
  const [mentionPrivacy, setMentionPrivacy] = useState<"everyone" | "followers" | "nobody">(
    "everyone",
  );
  const [securityPrefs, setSecurityPrefs] = useState({
    readReceipts: true,
    messageRequests: true,
    profileDiscovery: true,
  });
  const [youthChecks, setYouthChecks] = useState<Record<string, boolean>>({});
  const [wellbeing, setWellbeing] = useState({
    day: new Date().toISOString().slice(0, 10),
    ms: 0,
    goal: 120,
    quiet: false,
  });
  useEffect(() => {
    const key = "atfun_wellbeing_" + userId;
    const read = () => {
      try {
        const saved = localStorage.getItem(key);
        const today = new Date().toISOString().slice(0, 10);
        const parsed = saved ? JSON.parse(saved) : {};
        setWellbeing({
          day: today,
          ms: parsed.day === today ? Math.max(0, Number(parsed.ms) || 0) : 0,
          goal: Math.max(15, Math.min(480, Number(parsed.goal) || 120)),
          quiet: parsed.quiet === true,
        });
      } catch {
        setWellbeing({
          day: new Date().toISOString().slice(0, 10),
          ms: 0,
          goal: 120,
          quiet: false,
        });
      }
    };
    read();
    window.addEventListener("atfun-wellbeing-update", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("atfun-wellbeing-update", read);
      window.removeEventListener("storage", read);
    };
  }, [userId]);

  function updateWellbeing(patch: Partial<typeof wellbeing>) {
    setWellbeing((current) => {
      const next = { ...current, ...patch };
      try {
        localStorage.setItem("atfun_wellbeing_" + userId, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent("atfun-wellbeing-update", { detail: next }));
      } catch {
        toast.error("Could not save your well-being settings on this device.");
      }
      return next;
    });
  }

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
    setProfileLinks(Array.isArray(me.profile_links) ? me.profile_links : []);
    setSocialAccounts(Array.isArray(me.social_accounts) ? me.social_accounts : []);
    setGender(me.gender ?? "");
    setIsPrivate(!!me.is_private);
    setShowActivity(me.show_activity_status !== false);
    setMentionPrivacy(me.mention_privacy ?? "everyone");
  }, [me]);

  useEffect(() => {
    if (!avatarDraft) {
      setAvatarPreview("");
      return;
    }
    const url = URL.createObjectURL(avatarDraft);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarDraft]);

  async function applyAvatarDraft() {
    if (!avatarDraft) return;
    try {
      const image = await createImageBitmap(avatarDraft);
      const side = Math.min(image.width, image.height) / avatarZoom;
      const sx = (image.width - side) / 2;
      const sy = (image.height - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare the profile picture.");
      ctx.drawImage(image, sx, sy, side, side, 0, 0, 720, 720);
      image.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Could not prepare the profile picture."))),
          "image/webp",
          0.9,
        ),
      );
      const file = new File([blob], "profile-picture.webp", { type: "image/webp" });
      const uploaded = await changeImage(file, "avatar_url");
      if (uploaded) setAvatarDraft(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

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
        window.dispatchEvent(new Event("atfun-settings-update"));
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

  async function changeImage(file: File, field: "avatar_url" | "cover_url"): Promise<boolean> {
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
      await qc.invalidateQueries();
      toast.success(field === "cover_url" ? "Cover photo updated" : "Photo updated");
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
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
    const { error } = await (supabase as any)
      .from("profiles")
      .update({
        username: clean,
        display_name: displayName.trim() || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        website: website.trim() || null,
        interests: tags,
        profile_links: profileLinks
          .map((v) => v.trim())
          .filter(Boolean)
          .slice(0, 10),
        social_accounts: socialAccounts.filter((v) => v.url.trim()).slice(0, 8),
        gender: gender || null,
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
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Browser notifications are not supported here.");
      return;
    }
    if (window.Notification.permission !== "granted") {
      toast.error("Enable browser notifications first.");
      return;
    }
    try {
      new window.Notification("ATFUN", { body: "Your browser notifications are working." });
      toast.success("Test notification sent.");
    } catch {
      toast.error("Could not send a test notification in this browser.");
    }
  }

  function isBackupEligibleKey(key: string) {
    if (!/^atfun[_-]/i.test(key)) return false;
    if (/auth|password|passwd|token|secret|credential|session|private.?key/i.test(key))
      return false;
    if (key === "atfun-theme") return true;
    return (
      key.endsWith("_" + userId) ||
      key.includes("_" + userId + "_") ||
      key.includes("_" + userId + ":")
    );
  }

  function getBackupEntries(): [string, string][] {
    const entries: [string, string][] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !isBackupEligibleKey(key)) continue;
      const value = localStorage.getItem(key);
      if (value !== null) entries.push([key, value]);
    }
    return entries;
  }

  function exportSettings() {
    try {
      const entries = getBackupEntries();
      const payload = {
        format: "ATFUN_DEVICE_BACKUP",
        version: 1,
        application: "ATFUN",
        exportedAt: new Date().toISOString(),
        account: userId,
        theme,
        entries,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "atfun-device-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success("ATFUN device backup downloaded. Keep it somewhere safe.");
    } catch {
      toast.error("Backup could not be created. Check available device storage.");
    }
  }

  async function importSettings(file?: File) {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Backup file exceeds the 25 MB limit.");
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      // Continue supporting the earlier settings-only export format.
      if (
        parsed.format === "atfun-settings-v1" &&
        parsed.preferences &&
        typeof parsed.preferences === "object"
      ) {
        const next = {
          ...defaultPreferences,
          ...parsed.preferences,
          notifications: {
            ...defaultPreferences.notifications,
            ...(parsed.preferences.notifications || {}),
          },
        };
        setPrefs(next);
        localStorage.setItem("atfun_settings_v1_" + userId, JSON.stringify(next));
        toast.success("Settings preferences restored.");
        return;
      }
      if (
        parsed.format !== "ATFUN_DEVICE_BACKUP" ||
        parsed.version !== 1 ||
        !Array.isArray(parsed.entries)
      ) {
        throw new Error("This is not a supported ATFUN device backup.");
      }
      if (String(parsed.account) !== String(userId)) {
        throw new Error(
          "This backup belongs to a different account. Sign in to the matching account first.",
        );
      }
      const clean = parsed.entries.filter(
        (entry: unknown): entry is [string, string] =>
          Array.isArray(entry) &&
          entry.length === 2 &&
          typeof entry[0] === "string" &&
          isBackupEligibleKey(entry[0]) &&
          typeof entry[1] === "string",
      );
      if (!clean.length) throw new Error("No restorable ATFUN data was found.");
      if (clean.length > 2000) throw new Error("The backup contains too many records.");
      const bytes = clean.reduce(
        (total: number, entry: [string, string]) => total + entry[0].length + entry[1].length,
        0,
      );
      if (bytes > 20 * 1024 * 1024)
        throw new Error("Restored data exceeds the 20 MB safety limit.");
      const approved = window.confirm(
        "Restore " +
          clean.length +
          " saved ATFUN data items for this account? Matching local items will be replaced. Export a backup of this device first if you may need it.",
      );
      if (!approved) return;
      for (const [key, value] of clean) localStorage.setItem(key, value);
      if (parsed.theme === "dark" || parsed.theme === "light" || parsed.theme === "system") {
        await saveTheme(parsed.theme as Theme, userId);
      }
      toast.success("ATFUN data restored. Reloading the app…");
      window.setTimeout(() => window.location.reload(), 600);
    } catch (error) {
      toast.error((error as Error).message || "Could not restore this backup.");
    }
  }

  function clearLocalData() {
    const entries = getBackupEntries();
    if (!entries.length) {
      toast.info("No eligible ATFUN local data was found.");
      return;
    }
    const approved = window.confirm(
      "Delete " +
        entries.length +
        " eligible ATFUN data items from this device? This cannot be undone. Cloud records are not deleted. Export a backup first.",
    );
    if (!approved) return;
    entries.forEach(([key]) => localStorage.removeItem(key));
    toast.success("Eligible local ATFUN data cleared. Reloading…");
    window.setTimeout(() => window.location.reload(), 600);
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
    <main
      className={`relative z-10 min-h-[100dvh] w-full bg-background text-foreground ${shellClass}`}
    >
      <header className="flex items-center gap-3">
        {category && (
          <Button
            variant="outline"
            size="icon"
            aria-label={category === "profile" ? "Back to profile" : "Back to Settings"}
            onClick={() => {
              if (category === "profile" && me.username) {
                void navigate({ to: "/u/$username", params: { username: me.username } });
                return;
              }
              setCategory(null);
            }}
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
                {item === "normal" ? "Default" : item.slice(0, 1).toUpperCase() + item.slice(1)}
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
              {typeof window === "undefined" || !("Notification" in window)
                ? "Not supported"
                : window.Notification.permission}
              . Background push requires a configured push service.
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
          <div className="space-y-4">
            <section className="space-y-3">
              <p className="text-base font-extrabold">EDIT PROFILE PICTURE</p>
              <label className="flex cursor-pointer items-center gap-4">
                <UserAvatar profile={me} size={88} ring />
                <span className="font-bold text-primary">Edit picture</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setAvatarZoom(1);
                      setAvatarDraft(e.target.files[0]);
                    }
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </section>
            <label className="block text-sm font-extrabold">
              NAME
              <input
                className={inputCls + " mt-1"}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Name"
                maxLength={50}
              />
            </label>
            <label className="block text-sm font-extrabold">
              USERNAME
              <input
                className={inputCls + " mt-1"}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
              />
            </label>
            <label className="block text-sm font-extrabold">
              BIO
              <textarea
                className={inputCls + " mt-1"}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Bio"
                rows={4}
                maxLength={500}
              />
            </label>
            <section className="space-y-2 rounded-xl border border-ink/15 p-3">
              <p className="font-extrabold">ADD LINKS</p>
              {profileLinks.map((link, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    className={inputCls}
                    value={link}
                    onChange={(e) =>
                      setProfileLinks((old) =>
                        old.map((v, i) => (i === index ? e.target.value : v)),
                      )
                    }
                    placeholder="https://example.com"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setProfileLinks((old) => old.filter((_, i) => i !== index))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => setProfileLinks((old) => (old.length < 10 ? [...old, ""] : old))}
              >
                + Add link
              </Button>
            </section>
            <section className="space-y-2 rounded-xl border border-ink/15 p-3">
              <p className="font-extrabold">OTHER ACCOUNTS</p>
              {socialAccounts.map((account, index) => (
                <div key={index} className="space-y-2 rounded-lg border border-ink/10 p-2">
                  <div className="flex items-center gap-2">
                    <select
                      className={inputCls}
                      value={account.platform}
                      onChange={(e) =>
                        setSocialAccounts((old) =>
                          old.map((v, i) => (i === index ? { ...v, platform: e.target.value } : v)),
                        )
                      }
                    >
                      {[
                        "Instagram",
                        "TikTok",
                        "Facebook",
                        "YouTube",
                        "X",
                        "Threads",
                        "LinkedIn",
                        "Snapchat",
                        "Pinterest",
                        "WhatsApp",
                      ].map((platform) => (
                        <option key={platform}>{platform}</option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSocialAccounts((old) => old.filter((_, i) => i !== index))}
                    >
                      Remove
                    </Button>
                  </div>
                  <input
                    className={inputCls}
                    value={account.url}
                    onChange={(e) =>
                      setSocialAccounts((old) =>
                        old.map((v, i) => (i === index ? { ...v, url: e.target.value } : v)),
                      )
                    }
                    placeholder="Profile URL or username"
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setSocialAccounts((old) =>
                    old.length < 8 ? [...old, { platform: "Instagram", url: "" }] : old,
                  )
                }
              >
                + Add account
              </Button>
              <p className="text-xs text-muted-foreground">
                Choose a platform and add its profile link or username. App icons and links will
                appear on your profile.
              </p>
            </section>
            <label className="block text-sm font-extrabold">
              GENDER
              <select
                className={inputCls + " mt-1"}
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">Prefer not to say</option>
                <option value="Woman">Woman</option>
                <option value="Man">Man</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Self-describe">Self-describe</option>
              </select>
            </label>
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
          {avatarDraft && avatarPreview && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-5">
              <div className="w-full max-w-sm space-y-4 rounded-2xl bg-background p-5 text-foreground">
                <h3 className="text-lg font-extrabold">Adjust profile picture</h3>
                <div className="mx-auto h-56 w-56 overflow-hidden rounded-full border-4 border-primary bg-muted">
                  <img
                    src={avatarPreview}
                    alt="Profile picture preview"
                    className="h-full w-full object-cover"
                    style={{ transform: "scale(" + avatarZoom + ")" }}
                  />
                </div>
                <label className="block text-sm font-bold">
                  Zoom
                  <input
                    className="mt-2 w-full"
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={avatarZoom}
                    onChange={(e) => setAvatarZoom(Number(e.target.value))}
                  />
                </label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setAvatarDraft(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="button" className="flex-1" onClick={() => void applyAvatarDraft()}>
                    Use this picture
                  </Button>
                </div>
              </div>
            </div>
          )}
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
            {(
              [
                ["privacy", "Review who can see your profile and posts."],
                ["requests", "Only accept message and follow requests from people you know."],
                [
                  "personal",
                  "Never share passwords, verification codes or private contact details.",
                ],
                [
                  "trusted",
                  "Know how to contact a trusted person if something online feels unsafe.",
                ],
                ["report", "Block and report bullying, impersonation or inappropriate content."],
                ["breaks", "Take regular breaks and use quiet time when needed."],
              ] as const
            ).map(([key, label]) => (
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
          <h2 className="font-extrabold">Backup & Data Recovery</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Create a portable backup of eligible ATFUN data saved for this account on this device.
            Restore it later on a device signed in to the same ATFUN account.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={exportSettings}>
              ⬇ Export device backup
            </Button>
            <label className={`${settingButton} inline-flex cursor-pointer items-center`}>
              ⬆ Restore from backup
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void importSettings(file);
                  e.currentTarget.value = "";
                }}
              />
            </label>
          </div>
          <div className="mt-4 rounded-xl border border-ink/10 p-3">
            <h3 className="font-bold">Backup contents</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Includes eligible account-scoped ATFUN browser data and your device theme preference.
              Authentication tokens, passwords, credentials and session keys are deliberately
              excluded.
            </p>
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span>Eligible saved data items</span>
              <b className="tabular-nums">{getBackupEntries().length}</b>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span>Signed-in account</span>
              <b className="max-w-[55%] truncate">{userId}</b>
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <h3 className="font-bold">Recovery checklist</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Export a fresh backup regularly.</li>
              <li>Keep a second copy somewhere private and safe.</li>
              <li>Test restoring a backup before relying on it.</li>
              <li>Never share your backup file publicly.</li>
            </ul>
          </div>
          <div className="mt-3 rounded-xl border border-destructive/50 p-3">
            <h3 className="font-bold">Local data cleanup</h3>
            <p className="my-2 text-sm text-muted-foreground">
              This permanently removes eligible ATFUN data stored in this browser for this account.
              It does not delete cloud posts, messages or account records. Export a backup first.
            </p>
            <Button type="button" variant="destructive" onClick={clearLocalData}>
              Clear eligible local data
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            This is a device backup, not automatic cloud backup. Media files in IndexedDB, browser
            cache, downloaded files and server-side records may not be included. The backup is not
            encrypted; keep the JSON file private. File size is limited to 25 MB on import.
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
            Build healthy app habits with an on-device estimate of your active ATFUN time.
          </p>
          <div className="rounded-xl border border-ink/10 p-3">
            <div className="flex items-center justify-between gap-3">
              <b>Today's ATFUN time</b>
              <strong className="text-2xl tabular-nums">
                {Math.floor(wellbeing.ms / 60000)} min
              </strong>
            </div>
            <div className="my-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{
                  width:
                    Math.min(100, (Math.floor(wellbeing.ms / 60000) / wellbeing.goal) * 100) + "%",
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {Math.floor(wellbeing.ms / 60000)} of {wellbeing.goal} minute daily goal. Time is
              estimated while ATFUN is open and this tab is visible and focused.
            </p>
            <label className="mt-3 block text-sm font-bold" htmlFor="wellbeing-goal">
              Daily goal
            </label>
            <select
              id="wellbeing-goal"
              className={inputCls + " mt-1"}
              value={String(wellbeing.goal)}
              onChange={(event) => updateWellbeing({ goal: Number(event.target.value) })}
            >
              {[30, 60, 90, 120, 180, 240, 300, 360, 420, 480].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes
                </option>
              ))}
            </select>
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            {toggle(
              "Quiet mode",
              "Hide unread notification badges while you focus. Your notifications remain available in the Notifications page.",
              wellbeing.quiet,
              (value) => updateWellbeing({ quiet: value }),
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Quiet mode affects ATFUN's in-app unread badge only. It does not change Android system
              notifications or notifications from other apps.
            </p>
          </div>
          <div className="mt-3 rounded-xl border border-ink/10 p-3">
            <b>Healthy-use reminders</b>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Take a short break between long sessions.</li>
              <li>Keep sleep, schoolwork and offline activities a priority.</li>
              <li>Use Quiet mode when you need uninterrupted time.</li>
              <li>If online activity is upsetting, step away and talk with someone you trust.</li>
            </ul>
          </div>
          {toggle(
            "Data Saver",
            "Reduce automatic loading of data-heavy media where supported.",
            prefs.dataSaver,
            (value) => updatePrefs({ dataSaver: value }),
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Daily usage estimates and well-being preferences are stored locally on this device. This
            is not a device-wide screen-time report.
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
