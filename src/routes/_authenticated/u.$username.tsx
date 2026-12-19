import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { StoryRail } from "@/components/StoryRail";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type Profile, useBlockedIds, useMutedIds } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { AccountSwitcher } from "@/components/AccountSwitcher";
import { Button } from "@/components/ui/button";
import { PostCard, POST_SELECT, type PostRow } from "@/components/PostCard";
import { GridImage } from "@/components/GridImage";
import { ReportDialog } from "@/components/ReportDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowLeft,
  Instagram,
  Youtube,
  Facebook,
  Linkedin,
  Twitter,
  Music2,
  MessageCircle,
  Camera,
  Pin,
  Clapperboard,
  Globe,
  Grid3X3,
  Image as ImageIcon,
  Bookmark,
  Lock,
  MapPin,
  Repeat2,
  Share2,
  Pencil,
  BookmarkPlus,
  Eye,
  Plus,
  Play,
  Trash2,
  X,
  Settings,
} from "lucide-react";
import { uploadMedia, useMediaUrl } from "@/lib/atfun";
import { FollowRequests } from "@/components/FollowRequests";
import { PeopleListDialog } from "@/components/PeopleListDialog";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const pendingProfileFeatureClient = supabase as any;

function ProfileShareDialog({
  open,
  onOpenChange,
  profile,
  meId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
  meId: string;
}) {
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [friendSearch, setFriendSearch] = useState("");
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const { data: friends = [], isLoading } = useQuery({
    queryKey: ["profile-share-friends", meId],
    enabled: open && friendsOpen,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .neq("id", meId)
        .order("username")
        .limit(60);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });
  const profileUrl = window.location.origin + "/u/" + encodeURIComponent(profile.username);
  const title = (profile.display_name || profile.username) + " (@" + profile.username + ") — ATFUN";
  const description = profile.bio || "Follow @" + profile.username + " on ATFUN.";
  async function shareToApps() {
    const payload = { title, text: description, url: profileUrl };
    try {
      if (navigator.share) await navigator.share(payload);
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(title + "\n" + description + "\n" + profileUrl);
        toast.success("Profile link copied.");
      } else window.prompt("Copy this ATFUN profile link:", profileUrl);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      window.prompt("Copy this ATFUN profile link:", profileUrl);
    }
  }
  async function copyProfileLink() {
    const text = title + "\n" + description + "\n" + profileUrl;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast.success("Profile link copied.");
      } else window.prompt("Copy this ATFUN profile link:", text);
    } catch {
      window.prompt("Copy this ATFUN profile link:", text);
    }
  }
  async function copyUsername() {
    const handle = "@" + profile.username;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(handle);
        toast.success("Username copied.");
      } else window.prompt("Copy this ATFUN username:", handle);
    } catch {
      window.prompt("Copy this ATFUN username:", handle);
    }
  }
  function downloadProfileCard() {
    const popup = window.open("", "_blank", "width=520,height=680");
    if (!popup) {
      toast.error("Allow pop-ups to create your profile card.");
      return;
    }
    const escapeHtml = (value: string) =>
      value.replace(
        /[&<>"']/g,
        (char) =>
          ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
      );
    const bio = profile.bio || "";
    const card = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ATFUN profile card</title><style>body{font:16px Arial,sans-serif;background:#f3f5f8;color:#172033;padding:28px}.card{max-width:420px;margin:30px auto;background:#fff;border:3px solid #7c3aed;border-radius:18px;padding:28px;text-align:center;box-shadow:0 8px 24px #17203318}.logo{font-size:26px;font-weight:800;color:#7c3aed}.name{font-size:25px;font-weight:bold;margin:20px 0 4px}.handle{color:#64748b}.bio{margin:18px 0;white-space:pre-wrap}.link{overflow-wrap:anywhere;color:#6d28d9}.foot{margin-top:24px;color:#64748b;font-size:12px}@media print{body{background:#fff;padding:0}.card{margin:0 auto;box-shadow:none}}</style></head><body><div class="card"><div class="logo">ATFUN</div><div class="name">${escapeHtml(profile.display_name || profile.username)}</div><div class="handle">@${escapeHtml(profile.username)}</div>${bio ? '<p class="bio">' + escapeHtml(bio) + "</p>" : ""}<p class="link">${escapeHtml(profileUrl)}</p><div class="foot">Connect with me on ATFUN</div></div></body></html>`;
    popup.document.open();
    popup.document.write(card);
    popup.document.close();
    popup.focus();
    window.setTimeout(() => popup.print(), 300);
    toast.success("Profile card opened — choose Save as PDF to download it.");
  }

  async function sendToFriend(friend: Profile) {
    if (sendingTo) return;
    setSendingTo(friend.id);
    try {
      const { error } = await supabase.from("messages").insert({
        sender_id: meId,
        recipient_id: friend.id,
        body: "View @" + profile.username + " on ATFUN: " + profileUrl,
      });
      if (error) throw error;
      toast.success("Profile sent to @" + friend.username + ".");
      onOpenChange(false);
    } catch (error) {
      const e = error as { code?: string; message?: string };
      toast.error(
        e.code === "42501"
          ? "You can't message this person."
          : e.message || "Could not send this profile.",
      );
    } finally {
      setSendingTo(null);
    }
  }
  const query = friendSearch.trim().toLocaleLowerCase();
  const filteredFriends = friends.filter((friend) =>
    [friend.username, friend.display_name || ""].some((value) =>
      value.toLocaleLowerCase().includes(query),
    ),
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!top-auto !bottom-0 !left-1/2 !-translate-x-1/2 !translate-y-0 max-h-[88dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[20px] rounded-b-none border border-purple-200/60 bg-gradient-to-br from-[#6d28d9] via-[#581cba] to-[#4c1d95] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-white shadow-2xl sm:!top-1/2 sm:!bottom-auto sm:!-translate-y-1/2 sm:rounded-[20px]">
        <DialogTitle>Share this profile</DialogTitle>
        <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-2xl border border-purple-200/25 bg-[#300c69]/40 p-2.5">
          <Button
            className="col-span-2 min-h-11 border-2 border-[#e9d5ff] bg-white font-extrabold text-[#581cba] shadow-md hover:bg-white/90"
            onClick={() => void shareToApps()}
          >
            Share to apps
          </Button>
          <Button
            variant="outline"
            className="col-span-2 min-h-11 border border-[#c4a5fd] bg-[#7c3aed] font-extrabold text-white hover:bg-[#6d28d9]"
            onClick={() => void copyProfileLink()}
          >
            Copy profile link
          </Button>
          <Button
            variant="outline"
            className="col-span-2 min-h-11 border border-[#c4a5fd] bg-[#7c3aed] font-extrabold text-white hover:bg-[#6d28d9]"
            onClick={() => void copyUsername()}
          >
            Copy username
          </Button>
          <Button
            variant="outline"
            className="col-span-2 min-h-11 border border-[#c4a5fd] bg-[#7c3aed] font-extrabold text-white hover:bg-[#6d28d9]"
            onClick={downloadProfileCard}
          >
            Download profile card
          </Button>
          <Button
            variant="outline"
            className="col-span-2 min-h-11 border border-[#c4a5fd] bg-[#7c3aed] font-extrabold text-white hover:bg-[#6d28d9]"
            onClick={() => setFriendsOpen((value) => !value)}
          >
            Send in ATFUN
          </Button>
        </div>
        {friendsOpen && (
          <section className="mt-4 max-h-[260px] overflow-y-auto rounded-xl border border-purple-200/45 bg-[#24084f]/40 p-3 text-white">
            <h3 className="text-sm font-bold">Send this profile to an ATFUN account</h3>
            <input
              type="search"
              value={friendSearch}
              onChange={(event) => setFriendSearch(event.target.value)}
              placeholder="Search members"
              aria-label="Search members to share profile with"
              className="mt-2 h-10 w-full rounded-xl border border-purple-200/60 bg-[#4c1d95] px-3 text-sm text-white outline-none placeholder:text-purple-100/70 focus-visible:ring-2 focus-visible:ring-purple-200"
            />
            <div className="mt-2 max-h-52 space-y-1 overflow-y-auto">
              {isLoading && <p className="p-3 text-sm text-purple-100">Loading ATFUN accounts…</p>}
              {!isLoading && filteredFriends.length === 0 && (
                <p className="p-3 text-sm text-purple-100">No matching ATFUN accounts found.</p>
              )}
              {filteredFriends.map((friend) => (
                <button
                  key={friend.id}
                  type="button"
                  aria-label={`Send profile to @${friend.username}`}
                  disabled={!!sendingTo}
                  onClick={() => void sendToFriend(friend)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#e9d5ff] bg-white px-2 py-2 text-left text-[#241044] hover:bg-[#f5f3ff] disabled:opacity-50"
                >
                  <UserAvatar profile={friend} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">
                      {friend.display_name || friend.username}
                    </span>
                    <span className="block truncate text-xs text-[#5b4778]">
                      @{friend.username}
                    </span>
                  </span>
                  <span className="text-xs font-extrabold text-[#6d28d9]">
                    {sendingTo === friend.id ? "Sending…" : "Send"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
        <p className="mt-4 text-xs text-purple-100">
          Share to apps opens your phone’s share menu. Send in ATFUN delivers the profile link in a
          private message.
        </p>
      </DialogContent>
    </Dialog>
  );
}

function Cover({ path }: { path: string }) {
  const { data: url } = useMediaUrl(path);
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="h-full bg-muted">
        {url && (
          <button
            type="button"
            aria-label="View full cover photo"
            onClick={() => setOpen(true)}
            className="block h-full w-full cursor-zoom-in"
          >
            <img src={url} alt="Profile cover photo" className="h-full w-full object-cover" />
          </button>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[95dvh] max-w-5xl border-0 bg-black/95 p-2">
          <DialogTitle className="sr-only">Profile cover photo</DialogTitle>
          {url && (
            <img
              src={url}
              alt="Full-size profile cover photo"
              className="h-full w-full max-h-[100dvh] max-w-[100vw] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

type HighlightRow = {
  id: string;
  user_id: string;
  title: string;
  media_path: string;
  media_type: "image" | "video";
  created_at: string;
};

function HighlightThumb({ item, onOpen }: { item: HighlightRow; onOpen: () => void }) {
  const { data: url } = useMediaUrl(item.media_path);
  return (
    <button
      onClick={onOpen}
      className="flex w-[64px] shrink-0 flex-col items-center gap-1"
      aria-label={`View highlight ${item.title}`}
    >
      <span className="flex h-[66px] w-[66px] items-center justify-center overflow-hidden rounded-full border-[3px] border-[#1687f8] bg-white/10 shadow-[0_0_0_2px_rgba(22,135,248,0.2)]">
        {url ? (
          item.media_type === "video" ? (
            <span className="relative block h-full w-full bg-black">
              <video
                src={url}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
                aria-hidden="true"
              />
              <Play className="absolute inset-0 m-auto h-5 w-5 fill-white text-white drop-shadow" />
            </span>
          ) : (
            <img src={url} alt="" className="h-full w-full object-cover" />
          )
        ) : (
          <BookmarkPlus className="h-6 w-6" />
        )}
      </span>
      <span className="w-full truncate text-center text-[11px] font-semibold">{item.title}</span>
    </button>
  );
}

const PROFILE_STORY_SAMPLES = [
  {
    id: "day-out",
    label: "Day out",
    title: "A little sunshine ☀️",
    detail: "Moments worth keeping.",
    emoji: "🌅",
    background: "linear-gradient(145deg,#f97316,#ec4899 55%,#7c3aed)",
  },
  {
    id: "good-food",
    label: "Good food",
    title: "Good food, good mood 🍓",
    detail: "Sharing the little joys.",
    emoji: "🍓",
    background: "linear-gradient(145deg,#16a34a,#0d9488 52%,#0e7490)",
  },
  {
    id: "behind-scenes",
    label: "Behind scenes",
    title: "Behind the scenes 🎬",
    detail: "A peek at what I’m creating.",
    emoji: "🎬",
    background: "linear-gradient(145deg,#2563eb,#4f46e5 50%,#9333ea)",
  },
  {
    id: "memories",
    label: "Memories",
    title: "Making memories 💙",
    detail: "The best moments are shared.",
    emoji: "💙",
    background: "linear-gradient(145deg,#0891b2,#2563eb 55%,#1e3a8a)",
  },
];

function ProfileStorySamples() {
  const [selected, setSelected] = useState<(typeof PROFILE_STORY_SAMPLES)[number] | null>(null);
  return (
    <section aria-label="Sample profile stories" className="space-y-2 py-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold tracking-wide text-foreground">STORIES PREVIEW</h3>
        <span className="rounded-full bg-blue-600/10 px-2 py-1 text-[9px] font-extrabold text-blue-600 dark:text-blue-300">
          SAMPLE
        </span>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-1">
        {PROFILE_STORY_SAMPLES.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => setSelected(story)}
            aria-label={`Preview sample story: ${story.label}`}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className="grid h-[66px] w-[66px] place-items-center rounded-full bg-gradient-to-br from-blue-500 via-fuchsia-500 to-orange-400 p-[3px]">
              <span
                className="grid h-full w-full place-items-center rounded-full border-2 border-background text-2xl"
                style={{ background: story.background }}
              >
                {story.emoji}
              </span>
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold text-foreground">
              {story.label}
            </span>
          </button>
        ))}
      </div>
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-sm overflow-hidden border-0 bg-black p-0 text-white">
          <DialogTitle className="sr-only">{selected?.title ?? "Sample story preview"}</DialogTitle>
          {selected && (
            <div
              className="relative flex min-h-[65dvh] flex-col justify-between overflow-hidden p-5"
              style={{ background: selected.background }}
            >
              <div className="flex gap-1.5">
                <span className="h-1 flex-1 rounded-full bg-white" />
                <span className="h-1 flex-1 rounded-full bg-white/40" />
                <span className="h-1 flex-1 rounded-full bg-white/40" />
              </div>
              <div className="space-y-4 text-center">
                <div className="text-7xl">{selected.emoji}</div>
                <h4 className="text-2xl font-black">{selected.title}</h4>
                <p className="text-sm font-semibold text-white/90">{selected.detail}</p>
              </div>
              <div className="text-center text-[10px] font-extrabold tracking-[0.2em] text-white/80">
                SAMPLE STORY · PREVIEW ONLY
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function StoryHighlights({
  profileId,
  viewerId,
  isOwner,
}: {
  profileId: string;
  viewerId: string;
  isOwner: boolean;
}) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<HighlightRow | null>(null);
  const [adding, setAdding] = useState(false);
  async function shareHighlight(item: HighlightRow) {
    const shareUrl = window.location.href.split("#")[0] + "#highlights";
    const shareData = { title: item.title, text: "View this ATFUN highlight", url: shareUrl };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Profile link copied");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Could not share this highlight.");
    }
  }
  async function renameHighlight(item: HighlightRow) {
    if (!isOwner) return;
    const title = window
      .prompt("Rename highlight (up to 30 characters):", item.title)
      ?.trim()
      .slice(0, 30);
    if (!title || title === item.title) return;
    const { error } = await pendingProfileFeatureClient
      .from("story_highlights")
      .update({ title })
      .eq("id", item.id)
      .eq("user_id", viewerId);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["story-highlights", profileId] });
    setSelected({ ...item, title });
    toast.success("Highlight renamed");
  }
  const [newTitle, setNewTitle] = useState("");
  const [newFile, setNewFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    data: highlights = [],
    isLoading: highlightsLoading,
    isError: highlightsError,
    error: highlightsLoadError,
  } = useQuery<HighlightRow[]>({
    queryKey: ["story-highlights", profileId],
    queryFn: async () => {
      const { data, error } = await pendingProfileFeatureClient
        .from("story_highlights")
        .select("*")
        .eq("user_id", profileId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as HighlightRow[];
    },
  });
  const selectedIndex = selected ? highlights.findIndex((item) => item.id === selected.id) : -1;
  function moveHighlight(direction: -1 | 1) {
    if (selectedIndex < 0) return;
    const next = highlights[selectedIndex + direction];
    if (next) setSelected(next);
    else setSelected(null);
  }
  const { data: selectedUrl } = useMediaUrl(selected?.media_path);
  useEffect(() => {
    if (!selected || selected.media_type !== "image") return;
    const timer = window.setTimeout(() => {
      const next = highlights[selectedIndex + 1];
      setSelected(next ?? null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [selected?.id, selected?.media_type, selectedIndex, highlights]);
  async function remove(item: HighlightRow) {
    if (!isOwner || !confirm(`Remove "${item.title}" from highlights?`)) return;
    const { error } = await pendingProfileFeatureClient
      .from("story_highlights")
      .delete()
      .eq("id", item.id)
      .eq("user_id", viewerId);
    if (error) {
      toast.error(error.message);
      return;
    }
    const { error: storageError } = await supabase.storage.from("media").remove([item.media_path]);
    await qc.invalidateQueries({ queryKey: ["story-highlights", profileId] });
    setSelected(null);
    if (storageError) toast.warning("Highlight removed, but its media file could not be deleted.");
    else toast.success("Highlight removed");
  }
  async function addHighlight() {
    if (!isOwner || !newFile || saving) return;
    const title = newTitle.trim().slice(0, 30);
    if (!title) {
      toast.error("Give this highlight a name first.");
      return;
    }
    if (!newFile.type.startsWith("image/") && !newFile.type.startsWith("video/")) {
      toast.error("Choose a photo or video.");
      return;
    }
    setSaving(true);
    let mediaPath: string | null = null;
    try {
      const extensions: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "video/mp4": "mp4",
        "video/webm": "webm",
        "video/quicktime": "mov",
      };
      const extension = extensions[newFile.type];
      if (!extension) throw new Error("Choose a JPG, PNG, WebP photo or MP4, WebM, MOV video.");
      mediaPath = `${viewerId}/highlights/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(mediaPath, newFile, { contentType: newFile.type });
      if (uploadError) throw uploadError;
      const { error } = await pendingProfileFeatureClient.from("story_highlights").insert({
        user_id: viewerId,
        title,
        media_path: mediaPath,
        media_type: newFile.type.startsWith("video/") ? "video" : "image",
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["story-highlights", profileId] });
      setAdding(false);
      setNewTitle("");
      setNewFile(null);
      if (fileRef.current) fileRef.current.value = "";
      toast.success("Story highlight added to your profile.");
    } catch (error) {
      if (mediaPath) await supabase.storage.from("media").remove([mediaPath]);
      const e = error as { message?: string };
      toast.error(e.message || "Could not add this highlight.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <section
        aria-label="Story highlights"
        className="atfun-story-highlights flex gap-3 overflow-x-auto py-2"
      >
        {isOwner && (
          <button
            type="button"
            onClick={() => setAdding((value) => !value)}
            className="flex w-[64px] shrink-0 flex-col items-center gap-1"
            aria-expanded={adding}
          >
            <span className="flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full border-[3px] border-[#1687f8] bg-[#1687f8] p-0 text-white shadow-[0_0_0_2px_rgba(22,135,248,0.2)]">
              <Plus aria-hidden="true" className="block h-8 w-8 shrink-0 stroke-[3.5]" />
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold">New</span>
          </button>
        )}
        {highlightsLoading && (
          <p role="status" className="self-center text-xs text-muted-foreground">
            Loading highlights…
          </p>
        )}
        {highlightsError && (
          <p role="alert" className="self-center text-xs text-destructive">
            Highlights couldn’t load: {(highlightsLoadError as Error).message}
          </p>
        )}
        {highlights.map((item) => (
          <div key={item.id} className="relative">
            <HighlightThumb item={item} onOpen={() => setSelected(item)} />
            {isOwner && (
              <button
                onClick={() => void remove(item)}
                aria-label={`Delete ${item.title}`}
                className="absolute right-0 top-0 rounded-full bg-destructive p-1 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
      </section>
      {isOwner && adding && (
        <section className="mb-3 rounded-xl border border-white/35 bg-black/10 p-3">
          <h3 className="text-sm font-bold">Create a Story Highlight</h3>
          <input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value.slice(0, 30))}
            maxLength={30}
            placeholder="Highlight name"
            aria-label="Highlight name"
            className="mt-2 h-10 w-full rounded-lg border border-white/40 bg-white/10 px-3 text-sm text-white placeholder:text-white/65"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="mt-2 block w-full text-xs text-white file:mr-2 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-2 file:font-bold file:text-red-700"
            aria-label="Choose highlight photo or video"
            onChange={(event) => setNewFile(event.target.files?.[0] ?? null)}
          />
          {newFile && <p className="mt-1 text-xs text-white/75">{newFile.name}</p>}
          <div className="mt-3 flex gap-2">
            <Button disabled={saving} onClick={() => void addHighlight()}>
              {saving ? "Saving…" : "Add highlight"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                setAdding(false);
                setNewTitle("");
                setNewFile(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
            >
              Cancel
            </Button>
          </div>
        </section>
      )}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent
          showCloseButton={false}
          className="h-[100dvh] w-screen max-w-none overflow-hidden rounded-none border-0 bg-black p-0 text-white sm:rounded-none"
        >
          <DialogTitle className="sr-only">{selected?.title ?? "Story highlight"}</DialogTitle>
          {selected && (
            <div className="relative flex h-full w-full items-center justify-center bg-black">
              <div className="absolute left-3 right-3 top-3 z-20 h-1 overflow-hidden rounded-full bg-white/35">
                <span className="block h-full w-full rounded-full bg-white" />
              </div>
              <div className="absolute left-0 right-0 top-5 z-20 flex items-center gap-3 bg-gradient-to-b from-black/75 to-transparent px-4 pb-8 pt-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-extrabold text-white">{selected.title}</p>
                  <p className="text-xs font-semibold text-white/70">ATFUN HIGHLIGHT</p>
                </div>
                <button
                  type="button"
                  aria-label="Share highlight"
                  onClick={() => void shareHighlight(selected)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white hover:bg-white/15"
                >
                  <Share2 className="h-6 w-6" />
                </button>
                {isOwner && (
                  <button
                    type="button"
                    aria-label="Rename highlight"
                    onClick={() => void renameHighlight(selected)}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white hover:bg-white/15"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
                {isOwner && (
                  <button
                    type="button"
                    aria-label="Remove highlight"
                    onClick={() => void remove(selected)}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white hover:bg-white/15"
                  >
                    <Trash2 className="h-6 w-6" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close highlight"
                  onClick={() => setSelected(null)}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white hover:bg-white/15"
                >
                  <X className="h-9 w-9 stroke-[3]" />
                </button>
              </div>
              <button
                type="button"
                aria-label="Previous highlight"
                onClick={() => moveHighlight(-1)}
                className="absolute inset-y-20 left-0 z-10 w-1/4"
              />
              <button
                type="button"
                aria-label="Next highlight"
                onClick={() => moveHighlight(1)}
                className="absolute inset-y-20 right-0 z-10 w-1/4"
              />
              {selectedUrl && selected.media_type === "video" ? (
                <video
                  key={selected.id}
                  src={selectedUrl}
                  controls
                  autoPlay
                  playsInline
                  onEnded={() => moveHighlight(1)}
                  className="h-full w-full object-contain"
                />
              ) : selectedUrl ? (
                <img
                  src={selectedUrl}
                  alt={selected.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="text-sm font-bold text-white">Loading highlight…</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function getProfileHeaderForeground(hex: string) {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  const [red = 0, green = 0, blue = 0] = linear;
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.42 ? "#111111" : "#ffffff";
}

type ProfilePhotoKind = "avatar" | "cover" | "header";
const PROFILE_PHOTO_FILTERS = {
  none: "none",
  bright: "brightness(1.16) contrast(1.06) saturate(1.08)",
  warm: "sepia(.22) saturate(1.22) hue-rotate(-8deg)",
  cool: "saturate(1.08) hue-rotate(12deg)",
  mono: "grayscale(1) contrast(1.08)",
  vintage: "sepia(.35) contrast(.92) saturate(.82)",
  vivid: "saturate(1.45) contrast(1.08)",
} as const;
const PROFILE_PHOTO_FRAMES = {
  none: null,
  white: "#ffffff",
  gold: "#f5c542",
  blue: "#168cff",
  pink: "#ff5ca8",
} as const;
const PROFILE_PHOTO_STICKERS = ["none", "❤️", "✨", "🌸", "👑"] as const;

function ProfilePhotoEditor({
  open,
  kind,
  file,
  onOpenChange,
  onApply,
}: {
  open: boolean;
  kind: ProfilePhotoKind;
  file: File | null;
  onOpenChange: (open: boolean) => void;
  onApply: (file: File) => void;
}) {
  const [source, setSource] = useState("");
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [filter, setFilter] = useState<keyof typeof PROFILE_PHOTO_FILTERS>("none");
  const [frame, setFrame] = useState<keyof typeof PROFILE_PHOTO_FRAMES>("none");
  const [sticker, setSticker] = useState<(typeof PROFILE_PHOTO_STICKERS)[number]>("none");
  const [processing, setProcessing] = useState(false);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const isAvatar = kind === "avatar";
  const isHeader = kind === "header";
  const outputWidth = isAvatar ? 640 : 1200;
  const outputHeight = isAvatar ? 640 : 450;

  useEffect(() => {
    if (!file || !open) return;
    const url = URL.createObjectURL(file);
    setSource(url);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setFilter("none");
    setFrame("none");
    setSticker("none");
    return () => URL.revokeObjectURL(url);
  }, [file, open]);

  async function applyPhoto() {
    const image = imageRef.current;
    if (!image || !image.naturalWidth || processing) return;
    setProcessing(true);
    try {
      const baseScale = Math.max(
        outputWidth / image.naturalWidth,
        outputHeight / image.naturalHeight,
      );
      const cropWidth = outputWidth / (baseScale * zoom);
      const cropHeight = outputHeight / (baseScale * zoom);
      const maxX = Math.max(0, (image.naturalWidth - cropWidth) / 2);
      const maxY = Math.max(0, (image.naturalHeight - cropHeight) / 2);
      const sx = Math.max(
        0,
        Math.min(
          image.naturalWidth - cropWidth,
          (image.naturalWidth - cropWidth) / 2 + panX * maxX,
        ),
      );
      const sy = Math.max(
        0,
        Math.min(
          image.naturalHeight - cropHeight,
          (image.naturalHeight - cropHeight) / 2 + panY * maxY,
        ),
      );
      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo editor is unavailable in this browser.");
      context.filter = PROFILE_PHOTO_FILTERS[filter];
      context.drawImage(image, sx, sy, cropWidth, cropHeight, 0, 0, outputWidth, outputHeight);
      context.filter = "none";
      const frameColor = PROFILE_PHOTO_FRAMES[frame];
      if (frameColor) {
        const inset = Math.max(5, Math.round(Math.min(outputWidth, outputHeight) * 0.035));
        context.strokeStyle = frameColor;
        context.lineWidth = Math.max(5, Math.round(Math.min(outputWidth, outputHeight) * 0.055));
        context.strokeRect(inset, inset, outputWidth - inset * 2, outputHeight - inset * 2);
      }
      if (sticker !== "none") {
        context.save();
        context.font = `${Math.round(Math.min(outputWidth, outputHeight) * 0.22)}px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif`;
        context.textAlign = "right";
        context.textBaseline = "bottom";
        context.shadowColor = "rgba(0,0,0,.55)";
        context.shadowBlur = Math.max(4, Math.round(Math.min(outputWidth, outputHeight) * 0.025));
        context.fillText(
          sticker,
          outputWidth - Math.round(outputWidth * 0.07),
          outputHeight - Math.round(outputHeight * 0.06),
        );
        context.restore();
      }
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (value) =>
            value ? resolve(value) : reject(new Error("Could not create the edited photo.")),
          "image/jpeg",
          0.88,
        );
      });
      const output = new File([blob], `atfun-${kind}-${Date.now()}.jpg`, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
      onApply(output);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not edit this photo.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94dvh] w-[calc(100%-20px)] max-w-lg overflow-y-auto rounded-2xl p-4">
        <DialogTitle>
          Adjust {isAvatar ? "profile photo" : isHeader ? "profile background" : "cover photo"}
        </DialogTitle>
        <p className="text-xs text-muted-foreground">
          Drag the photo to reposition it, then adjust zoom, effects and decorations. The saved
          image uses this exact crop.
        </p>
        <div className="grid grid-cols-1 gap-3">
          <div
            className={`mx-auto w-full max-w-[360px] touch-none overflow-hidden rounded-xl bg-black ${isAvatar ? "aspect-square" : "aspect-[8/3]"}`}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, y: event.clientY, panX, panY };
            }}
            onPointerMove={(event) => {
              if (!drag.current) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              const scale = Math.max(1, zoom);
              setPanX(
                Math.max(
                  -1,
                  Math.min(
                    1,
                    drag.current.panX -
                      (((event.clientX - drag.current.x) / Math.max(1, bounds.width)) * 2) /
                        (scale - 1 || 1),
                  ),
                ),
              );
              setPanY(
                Math.max(
                  -1,
                  Math.min(
                    1,
                    drag.current.panY -
                      (((event.clientY - drag.current.y) / Math.max(1, bounds.height)) * 2) /
                        (scale - 1 || 1),
                  ),
                ),
              );
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            aria-label="Drag to reposition photo"
          >
            {source && (
              <img
                ref={imageRef}
                src={source}
                alt="Photo crop preview"
                draggable={false}
                className="h-full w-full select-none object-cover"
                style={{
                  filter: PROFILE_PHOTO_FILTERS[filter],
                  transform: `translate(${-panX * (zoom - 1) * 50}%, ${-panY * (zoom - 1) * 50}%) scale(${zoom})`,
                }}
              />
            )}
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            Touch and drag to move the photo. Use the zoom slider for precise sizing.
          </p>
          <div className="grid grid-cols-1 gap-2">
            <label className="text-xs font-bold" htmlFor="profile-photo-zoom">
              Photo size / zoom
            </label>
            <input
              id="profile-photo-zoom"
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="w-full accent-red-600"
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>Fit</span>
              <span>{zoom.toFixed(2)}×</span>
              <span>Zoom</span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="grid gap-1 text-xs font-bold">
              Photo effect
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as keyof typeof PROFILE_PHOTO_FILTERS)
                }
                className="h-10 min-w-0 rounded-lg border border-input bg-background px-2 text-sm font-normal"
              >
                <option value="none">Original</option>
                <option value="bright">Bright</option>
                <option value="warm">Warm</option>
                <option value="cool">Cool</option>
                <option value="mono">Black & white</option>
                <option value="vintage">Vintage</option>
                <option value="vivid">Vivid</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold">
              Photo frame
              <select
                value={frame}
                onChange={(event) =>
                  setFrame(event.target.value as keyof typeof PROFILE_PHOTO_FRAMES)
                }
                className="h-10 min-w-0 rounded-lg border border-input bg-background px-2 text-sm font-normal"
              >
                <option value="none">No frame</option>
                <option value="white">Classic white</option>
                <option value="gold">Gold</option>
                <option value="blue">Electric blue</option>
                <option value="pink">Pink</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold">
              Sticker
              <select
                value={sticker}
                onChange={(event) =>
                  setSticker(event.target.value as (typeof PROFILE_PHOTO_STICKERS)[number])
                }
                className="h-10 min-w-0 rounded-lg border border-input bg-background px-2 text-sm font-normal"
              >
                <option value="none">No sticker</option>
                <option value="❤️">❤️ Heart</option>
                <option value="✨">✨ Sparkles</option>
                <option value="🌸">🌸 Flower</option>
                <option value="👑">👑 Crown</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={processing}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!source || processing}
              onClick={() => void applyPhoto()}
            >
              {processing ? "Applying…" : "Use this photo"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const Route = createFileRoute("/_authenticated/u/$username")({
  head: ({ params }) => ({
    meta: [
      { title: `@${params.username} — ATFUN` },
      { name: "description", content: `@${params.username} on ATFUN` },
      { property: "og:title", content: `@${params.username} — ATFUN` },
      { property: "og:description", content: `@${params.username} on ATFUN` },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { username } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [openPost, setOpenPost] = useState<string | null>(null);
  const [postViewCounts, setPostViewCounts] = useState<Record<string, number>>({});
  const [profileShareOpen, setProfileShareOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [profileTab, setProfileTab] = useState<"posts" | "reels" | "reposts" | "pictures">("posts");
  const [profileTheme, setProfileTheme] = useState("default");
  const [profileLayout, setProfileLayout] = useState("classic");
  const [profileHeaderColor, setProfileHeaderColor] = useState("#b91c1c");
  const [profileHeaderImage, setProfileHeaderImage] = useState("");
  const [profileAppearanceOpen, setProfileAppearanceOpen] = useState(false);
  const [profilePresentationLoadedFor, setProfilePresentationLoadedFor] = useState<string | null>(
    null,
  );
  const [headerImageSaving, setHeaderImageSaving] = useState(false);
  const headerImageInputRef = useRef<HTMLInputElement>(null);
  const { data: profileHeaderImageUrl } = useMediaUrl(profileHeaderImage || undefined);
  const [interestsSaving, setInterestsSaving] = useState(false);
  const [photoEditor, setPhotoEditor] = useState<{ kind: ProfilePhotoKind; file: File } | null>(
    null,
  );
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const viewerScroller = useRef<HTMLDivElement>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["profile", username],
    queryFn: async () => {
      const { data: p, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .maybeSingle();
      if (error) throw error;
      if (!p) return null;
      const [posts, followers, following, amFollowing, requested] = await Promise.all([
        supabase
          .from("posts")
          .select(POST_SELECT)
          .eq("user_id", p.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("following_id", p.id),
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", p.id),
        supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", userId)
          .eq("following_id", p.id)
          .maybeSingle(),
        supabase
          .from("follow_requests")
          .select("requester_id")
          .eq("requester_id", userId)
          .eq("target_id", p.id)
          .maybeSingle(),
      ]);
      // The profile itself must remain accessible even if an optional related
      // table or a newer posts column is unavailable in the current database.
      // Load relationship counts and posts on a best-effort basis.
      return {
        profile: p as Profile,
        posts: (posts.error ? [] : (posts.data ?? [])) as unknown as PostRow[],
        followers: followers.error ? 0 : (followers.count ?? 0),
        following: following.error ? 0 : (following.count ?? 0),
        amFollowing: !amFollowing.error && !!amFollowing.data,
        requested: !requested.error && !!requested.data,
      };
    },
  });
  const { data: avatarPreviewUrl } = useMediaUrl(data?.profile.avatar_url);

  useEffect(() => {
    if (!data?.profile.id || data.profile.id !== userId) return;
    setProfilePresentationLoadedFor(null);
    try {
      const saved = JSON.parse(
        localStorage.getItem(`atfun_profile_presentation_v1_${userId}`) || "{}",
      );
      setProfileTheme(
        ["default", "ocean", "sunset", "forest", "royal", "rose", "midnight"].includes(saved.theme)
          ? saved.theme
          : "default",
      );
      setProfileLayout(
        ["classic", "centered", "compact"].includes(saved.layout) ? saved.layout : "classic",
      );
      setProfileHeaderColor(
        /^#[0-9a-fA-F]{6}$/.test(saved.headerColor) ? saved.headerColor : "#b91c1c",
      );
      setProfileHeaderImage(typeof saved.headerImage === "string" ? saved.headerImage : "");
    } catch {
      setProfileTheme("default");
      setProfileLayout("classic");
      setProfileHeaderColor("#b91c1c");
      setProfileHeaderImage("");
    }
    setProfilePresentationLoadedFor(userId);
  }, [data?.profile.id, userId]);

  useEffect(() => {
    if (!data?.profile.id || data.profile.id !== userId || profilePresentationLoadedFor !== userId)
      return;
    try {
      localStorage.setItem(
        `atfun_profile_presentation_v1_${userId}`,
        JSON.stringify({
          theme: profileTheme,
          layout: profileLayout,
          headerColor: profileHeaderColor,
          headerImage: profileHeaderImage,
        }),
      );
    } catch {
      toast.error("Could not save profile appearance on this device.");
    }
  }, [
    data?.profile.id,
    profilePresentationLoadedFor,
    profileHeaderColor,
    profileHeaderImage,
    profileLayout,
    profileTheme,
    userId,
  ]);

  const coverUpload = useMutation({
    mutationFn: async (file: File) => {
      if (!file.type.startsWith("image/")) throw new Error("Choose an image for your cover photo.");
      const path = await uploadMedia(userId, file);
      const { error } = await supabase
        .from("profiles")
        .update({ cover_url: path })
        .eq("id", userId);
      if (error) {
        await supabase.storage.from("media").remove([path]);
        throw error;
      }
      return path;
    },
    onSuccess: () => {
      toast.success("Cover photo updated.");
      void qc.invalidateQueries({ queryKey: ["profile", username] });
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error: Error) => toast.error(error.message || "Could not update cover photo."),
  });

  const avatarUpload = useMutation({
    mutationFn: async (file: File) => {
      if (!file.type.startsWith("image/"))
        throw new Error("Choose an image for your profile photo.");
      const path = await uploadMedia(userId, file);
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: path })
        .eq("id", userId);
      if (error) {
        await supabase.storage.from("media").remove([path]);
        throw error;
      }
      return path;
    },
    onSuccess: () => {
      toast.success("Profile photo updated.");
      void qc.invalidateQueries({ queryKey: ["profile", username] });
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error: Error) => toast.error(error.message || "Could not update profile photo."),
  });

  const removeCover = useMutation({
    mutationFn: async () => {
      const path = data?.profile.cover_url;
      const { error } = await supabase
        .from("profiles")
        .update({ cover_url: null })
        .eq("id", userId);
      if (error) throw error;
      if (path && !path.startsWith("http://") && !path.startsWith("https://"))
        await supabase.storage.from("media").remove([path]);
    },
    onSuccess: () => {
      toast.success("Cover photo removed.");
      void qc.invalidateQueries({ queryKey: ["profile", username] });
      void qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (error: Error) => toast.error(error.message || "Could not remove cover photo."),
  });

  async function editProfileInterests() {
    if (!data || !isMe || interestsSaving) return;
    const current = (data.profile.interests ?? []).join(", ");
    const value = window.prompt("Add up to 10 interests, separated by commas.", current);
    if (value === null) return;
    const interests = [
      ...new Set(
        value
          .split(",")
          .map((item) => item.trim().replace(/^#/, "").slice(0, 30))
          .filter(Boolean),
      ),
    ].slice(0, 10);
    setInterestsSaving(true);
    const { error } = await supabase.from("profiles").update({ interests }).eq("id", userId);
    setInterestsSaving(false);
    if (error) {
      toast.error(error.message || "Could not update your interests.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["profile", username] });
    await qc.invalidateQueries({ queryKey: ["me"] });
    toast.success("Profile interests updated.");
  }

  const follow = useMutation({
    mutationFn: async (action: "follow" | "unfollow" | "request" | "cancel") => {
      const pid = data?.profile.id;
      if (!pid) throw new Error("This profile is unavailable.");
      const { error } =
        action === "follow"
          ? await supabase.from("follows").insert({ follower_id: userId, following_id: pid })
          : action === "unfollow"
            ? await supabase
                .from("follows")
                .delete()
                .eq("follower_id", userId)
                .eq("following_id", pid)
            : action === "request"
              ? await supabase
                  .from("follow_requests")
                  .insert({ requester_id: userId, target_id: pid })
              : await supabase
                  .from("follow_requests")
                  .delete()
                  .eq("requester_id", userId)
                  .eq("target_id", pid);
      if (error) throw error;
    },
    onSuccess: (_, action) => {
      if (action === "request") toast.success("Follow request sent");
      qc.invalidateQueries({ queryKey: ["profile", username] });
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["suggested"] });
      qc.invalidateQueries({ queryKey: ["people"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const [list, setList] = useState<"followers" | "following" | null>(null);
  const {
    data: repostedPosts = [],
    isLoading: repostsLoading,
    error: repostsError,
  } = useQuery<PostRow[]>({
    queryKey: ["profile-reposts", data?.profile.id],
    enabled: !!data?.profile.id && profileTab === "reposts",
    queryFn: async () => {
      const profileId = data?.profile.id;
      if (!profileId) return [];
      const { data: repostRows, error: repostError } = await pendingProfileFeatureClient
        .from("post_reposts")
        .select("post_id,created_at")
        .eq("user_id", profileId)
        .order("created_at", { ascending: false });
      if (repostError) throw repostError;
      const repostRecords = (repostRows ?? []) as Array<{ post_id: string }>;
      const ids = repostRecords.map((row) => row.post_id);
      if (!ids.length) return [];
      const { data: posts, error: postsError } = await supabase
        .from("posts")
        .select(POST_SELECT)
        .in("id", ids);
      if (postsError) throw postsError;
      const byId = new Map((posts ?? []).map((post) => [post.id, post as unknown as PostRow]));
      return ids.map((id) => byId.get(id)).filter((post): post is PostRow => !!post);
    },
  });
  const { data: featuredPostIds = [], refetch: refetchFeatured } = useQuery<string[]>({
    queryKey: ["profile-featured-posts", data?.profile.id],
    enabled: !!data?.profile.id,
    queryFn: async () => {
      const profileId = data?.profile.id;
      if (!profileId) return [];
      const { data: rows, error } = await pendingProfileFeatureClient
        .from("profile_featured_posts")
        .select("post_id, position")
        .eq("user_id", profileId)
        .order("position", { ascending: true });
      if (error) throw error;
      const featuredRows = (rows ?? []) as Array<{ post_id: string }>;
      return featuredRows.map((row) => row.post_id);
    },
  });
  const featuredPosts = useMemo(
    () =>
      featuredPostIds
        .map((id) => data?.posts.find((post) => post.id === id))
        .filter(Boolean) as PostRow[],
    [featuredPostIds, data?.posts],
  );
  const toggleFeaturedPost = useMutation({
    mutationFn: async (postId: string) => {
      const profileId = data?.profile.id;
      if (!profileId || !isMe) throw new Error("Only the profile owner can feature posts.");
      if (featuredPostIds.includes(postId)) {
        const { error } = await pendingProfileFeatureClient
          .from("profile_featured_posts")
          .delete()
          .eq("user_id", profileId)
          .eq("post_id", postId);
        if (error) throw error;
        return false;
      }
      if (featuredPostIds.length >= 3)
        throw new Error("You can feature up to 3 posts. Remove one first.");
      const { error } = await pendingProfileFeatureClient
        .from("profile_featured_posts")
        .insert({ user_id: profileId, post_id: postId, position: featuredPostIds.length });
      if (error) throw error;
      return true;
    },
    onSuccess: async (added) => {
      toast.success(
        added ? "Post added to your featured section." : "Post removed from featured section.",
      );
      await refetchFeatured();
    },
    onError: (error) => toast.error(error.message || "Could not update featured posts."),
  });

  const visiblePosts = useMemo(
    () =>
      profileTab === "reels"
        ? (data?.posts ?? []).filter((post) =>
            /\.(mp4|webm|mov)(?:[?#].*)?$/i.test(post.image_url ?? ""),
          )
        : profileTab === "reposts"
          ? repostedPosts
          : profileTab === "pictures"
            ? (data?.posts ?? []).filter(
                (post) => !/\.(mp4|webm|mov)(?:[?#].*)?$/i.test(post.image_url ?? ""),
              )
            : (data?.posts ?? []),
    [data?.posts, profileTab, repostedPosts],
  );
  useEffect(() => {
    if (!openPost) return;
    const index = visiblePosts.findIndex((post) => post.id === openPost);
    const scroller = viewerScroller.current;
    if (index < 0 || !scroller) return;
    scroller.scrollTo({ top: index * scroller.clientHeight, behavior: "instant" });
  }, [openPost, visiblePosts]);

  // Load real, unique-viewer counts for every post type on the profile.
  useEffect(() => {
    const postIds = (data?.posts ?? []).map((post) => post.id);
    if (!postIds.length) {
      setPostViewCounts({});
      return;
    }
    let active = true;
    (supabase as any)
      .rpc("get_post_view_counts", { p_post_ids: postIds })
      .then(
        ({
          data: rows,
          error,
        }: {
          data: Array<{ post_id: string; view_count: number }> | null;
          error: unknown;
        }) => {
          if (error) throw error;
          if (!active) return;
          setPostViewCounts(
            Object.fromEntries(
              (rows ?? []).map((row) => [row.post_id, Number(row.view_count) || 0]),
            ),
          );
        },
      )
      .catch(() => {
        // Keep the profile usable while migration 0050 is being applied.
      });
    return () => {
      active = false;
    };
  }, [data?.posts]);

  // Opening a post records one view per signed-in viewer (never the creator's own visit).
  useEffect(() => {
    if (!openPost) return;
    let active = true;
    (supabase as any)
      .rpc("record_post_view", { p_post_id: openPost })
      .then(({ data: count, error }: { data: number | null; error: unknown }) => {
        if (error) throw error;
        if (active && count !== null) {
          setPostViewCounts((current) => ({ ...current, [openPost]: Number(count) || 0 }));
        }
      })
      .catch(() => {
        // The view counter becomes active once migration 0050 is applied.
      });
    return () => {
      active = false;
    };
  }, [openPost]);

  const { data: mutualFollowers = [] } = useQuery({
    queryKey: ["profile-mutual-followers", userId, data?.profile.id],
    enabled: !!data?.profile.id && data.profile.id !== userId,
    queryFn: async () => {
      const [mine, theirs] = await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id", userId),
        supabase.from("follows").select("follower_id").eq("following_id", data!.profile.id),
      ]);
      if (mine.error) throw mine.error;
      if (theirs.error) throw theirs.error;
      const mineIds = new Set((mine.data ?? []).map((row) => row.following_id));
      const ids = (theirs.data ?? [])
        .map((row) => row.follower_id)
        .filter((id) => id !== userId && mineIds.has(id))
        .slice(0, 3);
      if (!ids.length) return [];
      const { data: people, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", ids);
      if (error) throw error;
      return ids.map((id) => people?.find((person) => person.id === id)).filter(Boolean);
    },
  });

  const { data: blocked } = useBlockedIds(userId);
  const { data: muted } = useMutedIds(userId);
  const [reporting, setReporting] = useState(false);
  const mute = useMutation({
    mutationFn: async (next: boolean) => {
      const pid = data?.profile.id;
      if (!pid) throw new Error("This profile is unavailable.");
      const { error } = next
        ? await supabase.from("mutes").insert({ muter_id: userId, muted_id: pid })
        : await supabase.from("mutes").delete().eq("muter_id", userId).eq("muted_id", pid);
      if (error) throw error;
    },
    onSuccess: (_, next) => {
      toast.success(next ? "Muted — their posts won't show in your feed" : "Unmuted");
      qc.invalidateQueries({ queryKey: ["mutes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const block = useMutation({
    mutationFn: async (next: boolean) => {
      const pid = data?.profile.id;
      if (!pid) throw new Error("This profile is unavailable.");
      if (next) {
        const { error } = await supabase
          .from("blocks")
          .insert({ blocker_id: userId, blocked_id: pid });
        if (error) throw error;
        await supabase.from("follows").delete().eq("follower_id", userId).eq("following_id", pid);
      } else {
        const { error } = await supabase
          .from("blocks")
          .delete()
          .eq("blocker_id", userId)
          .eq("blocked_id", pid);
        if (error) throw error;
      }
    },
    onSuccess: (_, next) => {
      toast.success(next ? "User blocked" : "User unblocked");
      qc.invalidateQueries({ queryKey: ["blocks"] });
      qc.invalidateQueries({ queryKey: ["profile", username] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isError)
    return (
      <div role="alert">
        <p>Couldn’t load this profile.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  if (isLoading) return <LoadingFeedback retry={() => refetch()} />;
  if (!data) return <p className="text-center text-muted-foreground">User not found.</p>;
  const { profile, posts } = data;
  const isMe = profile.id === userId;
  const isBlocked = !!blocked?.has(profile.id);
  const locked = !isMe && !!profile.is_private && !data.amFollowing;
  const followAction = data.amFollowing
    ? "unfollow"
    : data.requested
      ? "cancel"
      : profile.is_private
        ? "request"
        : "follow";
  const site = profile.website
    ? /^https?:\/\//i.test(profile.website)
      ? profile.website
      : `https://${profile.website}`
    : null;
  return (
    <div
      className={`atfun-profile atfun-profile-prototype profile-theme-${profileTheme} profile-layout-${profileLayout} w-full space-y-0 font-sans tracking-normal`}
    >
      <style>{`.atfun-profile-prototype{background:hsl(var(--background));color:hsl(var(--foreground));font-weight:700;padding:0 0 18px;border-radius:0;overflow:visible}.atfun-profile-prototype .atfun-profile-content{background:hsl(var(--background));color:hsl(var(--foreground));min-height:100dvh}.atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3{background:hsl(var(--background))}.atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3>div{background:hsl(var(--card))}.dark .atfun-profile-prototype .atfun-profile-content{background:#000;color:#fff}.dark .atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3{background:#000}.dark .atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3>div{background:#111}.atfun-profile-prototype .atfun-profile-content .atfun-profile-tabs{background:#fff;color:#000}.dark .atfun-profile-prototype .atfun-profile-content .atfun-profile-tabs{background:#000;color:#fff}.atfun-profile-prototype .text-muted-foreground{color:hsl(var(--muted-foreground))!important;font-weight:700!important}.atfun-profile-prototype .border-border{border-color:hsl(var(--border))!important}.atfun-profile-prototype .profile-theme-ocean{background:#000}.atfun-profile-prototype.profile-theme-ocean{background:hsl(var(--background))}.atfun-profile-prototype.profile-theme-sunset{background:#000}.atfun-profile-prototype.profile-theme-forest{background:#000}.atfun-profile-prototype.profile-theme-royal{background:#000}.atfun-profile-prototype.profile-theme-rose{background:#000}.atfun-profile-prototype.profile-theme-midnight{background:#000}.atfun-profile-prototype .atfun-ig-stat,.atfun-profile-prototype .atfun-ig-stat span{color:hsl(var(--foreground))!important;font-weight:800!important}.atfun-profile-prototype .atfun-profile-tabs{border:0!important}.atfun-profile-prototype .atfun-profile-tabs button{color:hsl(var(--foreground));font-weight:800!important;border:0!important;border-top:0!important;border-bottom:0!important;box-shadow:none!important}.atfun-profile-prototype.profile-layout-centered .atfun-ig-profile-top{display:flex;flex-direction:column;align-items:center;text-align:center}.atfun-profile-prototype.profile-layout-centered .atfun-ig-identity{text-align:center}.atfun-profile-prototype.profile-layout-compact .atfun-ig-avatar{width:76px}.atfun-profile-prototype.profile-layout-compact .atfun-ig-profile-top{gap:9px}.atfun-profile-prototype .atfun-profile-content>section{gap:8px}.atfun-profile-prototype .atfun-ig-profile-top{gap:10px!important}.atfun-profile-prototype .atfun-profile-avatar-wrap button>div>div>div{border:0!important;box-shadow:none!important;outline:0!important;background:transparent!important}.atfun-profile-prototype .atfun-ig-profile-top .atfun-ig-stats p:first-child{font-size:14px!important;line-height:1.05!important}.atfun-profile-prototype .atfun-ig-profile-top .atfun-ig-stats p:last-child{font-size:10px!important;line-height:1.1!important}.atfun-profile-prototype .atfun-ig-profile-top .atfun-ig-stats p:first-child{font-size:16px;line-height:1.1}.atfun-profile-prototype .atfun-profile-tabs button{padding-top:8px;padding-bottom:8px;border:0!important}.atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3{width:calc(100% + 16px);margin-left:-8px;gap:2px}.atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3>div{border-radius:0}.atfun-profile-prototype .atfun-profile-sticky{position:static;top:auto;z-index:auto;isolation:auto;height:auto;max-height:none;min-height:0;overflow:visible;overscroll-behavior:auto;padding-bottom:0;margin-bottom:0;background:#b91c1c;border-bottom:3px solid #1687f8;box-shadow:none;display:block;color:var(--profile-header-foreground)}.atfun-profile-prototype .atfun-profile-sticky :is(h1,h2,h3,p,button,[role=button]){color:var(--profile-header-foreground)!important;text-shadow:0 1px 3px rgba(0,0,0,.55)}.atfun-profile-prototype .atfun-profile-sticky :is(button,[role=button]) svg{color:var(--profile-header-foreground)!important}.atfun-profile-prototype .atfun-profile-tabs{margin-bottom:0!important;padding-bottom:0!important}.atfun-profile-prototype .atfun-profile-content>div.grid.grid-cols-3{margin-top:0!important}.atfun-profile-prototype .atfun-profile-sticky>header{padding-top:6px;padding-bottom:6px}.atfun-profile-prototype .atfun-profile-sticky>section{gap:8px!important;min-height:0}.atfun-profile-prototype .atfun-profile-sticky>section>div.flex.w-full.flex-nowrap{gap:8px}.atfun-profile-prototype .atfun-profile-sticky>section>div.flex.w-full.flex-nowrap button{height:40px;min-height:40px;font-size:14px}.atfun-profile-prototype .atfun-profile-sticky .atfun-profile-tabs button{padding-top:8px;padding-bottom:8px}.atfun-profile-prototype .atfun-profile-sticky .atfun-profile-tabs svg{width:24px;height:24px}.atfun-profile-prototype :is(p,span,h1,h2,h3,h4,label,button,a,small,strong){font-weight:700}.atfun-profile-prototype :is(input,textarea,select){font-weight:700;color:hsl(var(--foreground));background:hsl(var(--card));border-color:hsl(var(--border))}.atfun-profile-prototype :is(input,textarea,select)::placeholder{color:hsl(var(--muted-foreground));opacity:1}.atfun-profile-prototype .atfun-profile-tabs button[aria-pressed=true]{background:hsl(var(--accent))!important;color:hsl(var(--accent-foreground))!important}.atfun-profile-prototype .atfun-profile-tabs button[aria-pressed=false]{color:hsl(var(--foreground))!important;opacity:1}`}</style>
      <div className="atfun-profile-content">
        <div
          className="atfun-profile-sticky"
          style={
            profileHeaderImageUrl
              ? ({
                  "--profile-header-foreground": "#ffffff",
                  color: "#ffffff",
                  backgroundColor: profileHeaderColor,
                  backgroundImage: `linear-gradient(rgba(0,0,0,.62), rgba(0,0,0,.62)), url("${profileHeaderImageUrl}")`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                } as CSSProperties)
              : ({
                  "--profile-header-foreground": getProfileHeaderForeground(profileHeaderColor),
                  color: getProfileHeaderForeground(profileHeaderColor),
                  backgroundColor: profileHeaderColor,
                } as React.CSSProperties)
          }
        >
          <header className="flex items-center justify-between gap-3 py-1">
            <div className="flex min-w-0 items-center gap-3">
              <Link to="/feed" aria-label="Back to Home" className="shrink-0 p-1">
                <ArrowLeft className="h-6 w-6" />
              </Link>
              <div className="flex min-w-0 flex-col items-start gap-0">
                <h1 className="truncate text-sm font-extrabold leading-tight">
                  {profile.display_name || profile.username}
                </h1>
                <span className="truncate text-xs font-bold text-[#1687f8]">
                  @{profile.username}
                </span>
              </div>
              <VerifiedBadge verified={profile.is_verified} size={15} />
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {isMe && (
                <AccountSwitcher
                  meId={userId}
                  username={profile.username}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15"
                />
              )}
              {!isMe && !isBlocked && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="More options">
                      <Share2 className="h-6 w-6" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => mute.mutate(!muted?.has(profile.id))}>
                      {muted?.has(profile.id) ? "Unmute" : "Mute"}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setReporting(true)}>
                      Report account
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() =>
                        confirm(
                          `Block @${profile.username}? They won't be able to message, follow or comment on your posts.`,
                        ) && block.mutate(true)
                      }
                    >
                      Block
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {isMe && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Profile options"
                  onClick={() => setProfileMenuOpen(true)}
                  className="h-11 w-11"
                >
                  <Settings className="h-7 w-7 stroke-[3]" />
                </Button>
              )}
            </div>
          </header>

          <Dialog open={profileMenuOpen} onOpenChange={setProfileMenuOpen}>
            <DialogContent
              showCloseButton={false}
              className="fixed inset-0 z-[300] h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-0 bg-blue-700 p-0 text-white shadow-none sm:rounded-none"
            >
              <div className="flex h-full flex-col overflow-y-auto px-6 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))]">
                <div className="mb-8 flex items-center justify-between">
                  <DialogTitle className="text-2xl font-black text-white">SETTINGS</DialogTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="h-12 w-12 text-white hover:bg-white/15"
                  >
                    <X className="h-9 w-9 stroke-[4]" />
                  </Button>
                </div>
                <nav className="flex flex-col gap-1">
                  {[
                    {
                      label: "Accessibility",
                      action: () =>
                        navigate({ to: "/settings", search: { section: "accessibility" } }),
                    },
                    {
                      label: "Account",
                      action: () => navigate({ to: "/settings", search: { section: "account" } }),
                    },
                    {
                      label: "Account and safety",
                      action: () => navigate({ to: "/settings", search: { section: "privacy" } }),
                    },
                    {
                      label: "Appearance",
                      action: () =>
                        navigate({ to: "/settings", search: { section: "appearance" } }),
                    },
                    {
                      label: "Backup and restore",
                      action: () => navigate({ to: "/settings", search: { section: "backup" } }),
                    },
                    {
                      label: "Customize profile background",
                      action: () => setProfileAppearanceOpen(true),
                    },
                    {
                      label: "Digital well-being",
                      action: () => navigate({ to: "/settings", search: { section: "wellbeing" } }),
                    },
                    {
                      label: "Notifications settings",
                      action: () =>
                        navigate({ to: "/settings", search: { section: "notifications" } }),
                    },
                    {
                      label: "Quick actions",
                      action: () => navigate({ to: "/settings", search: { section: "quick" } }),
                    },
                    {
                      label: "Tools and services",
                      action: () => navigate({ to: "/settings", search: { section: "more" } }),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={async () => {
                        setProfileMenuOpen(false);
                        try {
                          await item.action();
                        } catch {
                          toast.error("Could not open this menu option. Please try again.");
                        }
                      }}
                      className="w-full rounded-lg px-3 py-4 text-left text-lg font-black text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>
            </DialogContent>
          </Dialog>

          <ProfilePhotoEditor
            open={photoEditor !== null}
            kind={photoEditor?.kind ?? "avatar"}
            file={photoEditor?.file ?? null}
            onOpenChange={(open) => {
              if (!open) setPhotoEditor(null);
            }}
            onApply={(editedFile) => {
              if (photoEditor?.kind === "cover") coverUpload.mutate(editedFile);
              else if (photoEditor?.kind === "avatar") avatarUpload.mutate(editedFile);
              else if (photoEditor?.kind === "header") {
                setHeaderImageSaving(true);
                void uploadMedia(userId, editedFile)
                  .then((path) => {
                    setProfileHeaderImage(path);
                    toast.success("Profile background picture uploaded.");
                  })
                  .catch((error) =>
                    toast.error(
                      (error as Error).message || "Could not upload the background picture.",
                    ),
                  )
                  .finally(() => setHeaderImageSaving(false));
              }
              setPhotoEditor(null);
            }}
          />
          <Dialog open={profileAppearanceOpen} onOpenChange={setProfileAppearanceOpen}>
            <DialogContent className="z-[220] max-h-[85dvh] overflow-y-auto">
              <DialogTitle>Customize profile background</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Choose a solid color or upload a picture for the red profile header area.
              </p>
              <label className="block text-sm font-bold" htmlFor="profile-header-color">
                Background color
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="profile-header-color"
                  type="color"
                  value={profileHeaderColor}
                  onChange={(event) => {
                    setProfileHeaderColor(event.target.value);
                    setProfileHeaderImage("");
                  }}
                  className="h-12 w-16 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="text-sm font-bold">{profileHeaderColor.toUpperCase()}</span>
              </div>
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={headerImageSaving}
                  onClick={() => headerImageInputRef.current?.click()}
                >
                  {headerImageSaving ? "Uploading…" : "Upload a background picture"}
                </Button>
                <input
                  ref={headerImageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    event.currentTarget.value = "";
                    if (!file) return;
                    setPhotoEditor({ kind: "header", file });
                  }}
                />
                {profileHeaderImage && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setProfileHeaderImage("")}
                  >
                    Remove background picture
                  </Button>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setProfileAppearanceOpen(false)}
                >
                  Close
                </Button>
                <Button type="button" onClick={() => setProfileAppearanceOpen(false)}>
                  Save appearance
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <ProfileShareDialog
            open={profileShareOpen}
            onOpenChange={setProfileShareOpen}
            profile={profile}
            meId={userId}
          />
          <Dialog open={avatarPreviewOpen} onOpenChange={setAvatarPreviewOpen}>
            <DialogContent className="!fixed !inset-0 !left-0 !top-0 !z-[150] !m-0 !flex !h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 items-center justify-center overflow-hidden rounded-none border-0 bg-black p-4 [&>button]:!right-3 [&>button]:!top-3 [&>button]:!z-[160] [&>button]:!flex [&>button]:!h-12 [&>button]:!w-12 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:border-2 [&>button]:!border-[#1687f8] [&>button]:!bg-black [&>button]:!text-[#1687f8] [&>button]:!opacity-100 [&>button]:shadow-lg [&>button>svg]:!h-8 [&>button>svg]:!w-8 [&>button>svg]:!stroke-[3]">
              <DialogTitle className="sr-only">Profile photo</DialogTitle>
              {avatarPreviewUrl ? (
                <img
                  src={avatarPreviewUrl}
                  alt={profile.display_name || profile.username}
                  className="block max-h-[calc(100dvh-32px)] max-w-[calc(100vw-32px)] rounded-none border-4 border-black object-contain"
                />
              ) : (
                <p className="p-8 text-center text-white">No profile photo is available.</p>
              )}
            </DialogContent>
          </Dialog>
          <section className="space-y-2">
            <div className="atfun-ig-profile-top flex items-center gap-4">
              <div className="atfun-ig-stats flex min-w-0 flex-1 justify-around gap-2 text-center">
                <Stat n={locked ? null : posts.length} label="posts" />
                <button
                  disabled={locked}
                  onClick={() => setList("followers")}
                  className="disabled:opacity-60"
                >
                  <Stat n={data.followers} label="followers" />
                </button>
                <button
                  disabled={locked}
                  onClick={() => setList("following")}
                  className="disabled:opacity-60"
                >
                  <Stat n={data.following} label="following" />
                </button>
              </div>
              <div className="atfun-profile-avatar-wrap relative shrink-0">
                <button
                  type="button"
                  aria-label="View profile photo"
                  onClick={() => setAvatarPreviewOpen(true)}
                  className="block rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <UserAvatar profile={profile} size={60} />
                </button>
                {isMe && (
                  <>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      aria-label="Choose profile photo"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          setPhotoEditor({ kind: "avatar", file });
                        }
                        event.currentTarget.value = "";
                      }}
                    />
                  </>
                )}
              </div>
            </div>

            {(profile.bio ||
              site ||
              profile.profile_links?.length ||
              profile.social_accounts?.length) && (
              <div className="space-y-2 text-sm">
                {profile.bio && (
                  <div>
                    <p className="whitespace-pre-line leading-snug">
                      {bioExpanded || profile.bio.length <= 160
                        ? profile.bio
                        : profile.bio.slice(0, 160).trimEnd() + "…"}
                    </p>
                    {profile.bio.length > 160 && (
                      <button
                        type="button"
                        className="mt-1 font-extrabold text-primary"
                        onClick={() => setBioExpanded((value) => !value)}
                      >
                        {bioExpanded ? "See less" : "See more"}
                      </button>
                    )}
                  </div>
                )}
                {site && (
                  <a
                    href={site}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex items-center gap-1 font-semibold text-primary"
                  >
                    <Globe className="h-4 w-4" />
                    {profile.website}
                  </a>
                )}
                {(profile.profile_links ?? []).map((link, index) => {
                  const href = /^https?:\/\//i.test(link) ? link : "https://" + link;
                  return (
                    <a
                      key={index}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="block break-all font-semibold text-primary"
                    >
                      {link}
                    </a>
                  );
                })}
                {!!profile.social_accounts?.length && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {profile.social_accounts.map((account, index) => {
                      const raw = account.url.trim();
                      const href = /^https?:\/\//i.test(raw)
                        ? raw
                        : "https://" +
                          (account.platform.toLowerCase() === "instagram"
                            ? "instagram.com/"
                            : account.platform.toLowerCase() === "tiktok"
                              ? "tiktok.com/@"
                              : account.platform.toLowerCase() === "youtube"
                                ? "youtube.com/"
                                : account.platform.toLowerCase() === "facebook"
                                  ? "facebook.com/"
                                  : account.platform.toLowerCase() === "x"
                                    ? "x.com/"
                                    : account.platform.toLowerCase() === "threads"
                                      ? "threads.net/@"
                                      : account.platform.toLowerCase() === "linkedin"
                                        ? "linkedin.com/in/"
                                        : account.platform.toLowerCase() === "snapchat"
                                          ? "snapchat.com/add/"
                                          : account.platform.toLowerCase() === "pinterest"
                                            ? "pinterest.com/"
                                            : account.platform.toLowerCase() === "whatsapp"
                                              ? "wa.me/"
                                              : "") +
                          raw.replace(/^@/, "");
                      const platform = account.platform.toLowerCase();
                      const Icon =
                        platform === "instagram"
                          ? Instagram
                          : platform === "youtube"
                            ? Youtube
                            : platform === "facebook"
                              ? Facebook
                              : platform === "linkedin"
                                ? Linkedin
                                : platform === "x"
                                  ? Twitter
                                  : platform === "tiktok"
                                    ? Music2
                                    : platform === "snapchat"
                                      ? Camera
                                      : platform === "pinterest"
                                        ? Pin
                                        : platform === "threads" || platform === "whatsapp"
                                          ? MessageCircle
                                          : Globe;
                      return (
                        <a
                          key={index}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          aria-label={account.platform}
                          title={account.platform}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/20 bg-card text-primary"
                        >
                          <Icon className="h-5 w-5" />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {!isMe && mutualFollowers.length > 0 && (
              <div className="flex items-center gap-3 py-1">
                <div className="flex -space-x-3">
                  {mutualFollowers.map(
                    (person) =>
                      person && (
                        <span key={person.id} className="rounded-full border-2 border-background">
                          <UserAvatar profile={person} size={34} />
                        </span>
                      ),
                  )}
                </div>
                <p className="min-w-0 text-sm leading-tight text-muted-foreground">
                  Followed by{" "}
                  <span className="font-semibold text-foreground">
                    {mutualFollowers[0]?.username}
                  </span>
                  {mutualFollowers.length > 1 ? `, ${mutualFollowers[1]?.username}` : ""}
                  {mutualFollowers.length > 2 ? " and others" : ""}
                </p>
              </div>
            )}
            <div className="flex w-full flex-nowrap gap-1">
              {isMe ? (
                <>
                  <Button
                    asChild
                    className="h-10 min-w-0 flex-1 whitespace-nowrap border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.55)] bg-green-600 px-0.5 text-[10px] font-extrabold tracking-tight text-white hover:bg-green-700"
                  >
                    <Link to="/settings" search={{ section: "profile" }}>
                      EDIT PROFILE
                    </Link>
                  </Button>
                  <Button
                    className="h-10 min-w-0 flex-[1.35] justify-center gap-0.5 whitespace-nowrap border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.55)] bg-green-600 px-0.5 text-[8px] font-extrabold tracking-[-0.04em] text-white hover:bg-green-700"
                    aria-label="Share profile"
                    onClick={() => setProfileShareOpen(true)}
                  >
                    <Share2 className="h-2 w-2 shrink-0" />
                    <span className="min-w-0 text-[8px] leading-none">SHARE PROFILE</span>
                  </Button>
                  <Button
                    asChild
                    className="h-10 min-w-0 flex-1 whitespace-nowrap border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.55)] bg-red-600 px-0.5 text-[10px] font-extrabold tracking-tight text-white hover:bg-red-700"
                  >
                    <Link to="/menu/$feature" params={{ feature: "atfun-live" }}>
                      <span className="mr-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                      GO LIVE
                    </Link>
                  </Button>
                </>
              ) : isBlocked ? (
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={block.isPending}
                  onClick={() => block.mutate(false)}
                >
                  Unblock
                </Button>
              ) : (
                <>
                  <Button
                    variant={data.amFollowing || data.requested ? "secondary" : "default"}
                    className="flex-1"
                    disabled={follow.isPending}
                    onClick={() => follow.mutate(followAction)}
                  >
                    {data.amFollowing ? "Following" : data.requested ? "Requested" : "Follow"}
                  </Button>
                  <Button asChild variant="secondary" className="flex-1">
                    <Link to="/chat/$userId" params={{ userId: profile.id }}>
                      Message
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Share profile"
                    onClick={() => setProfileShareOpen(true)}
                  >
                    <Share2 className="h-5 w-5" />
                  </Button>
                </>
              )}
            </div>
          </section>
          {isMe && <FollowRequests meId={userId} />}
          {!isBlocked && !locked && isMe && <ProfileStorySamples />}
          {!isBlocked && !locked && <StoryRail userId={userId} profileId={profile.id} />}
          {!isBlocked && !locked && (
            <StoryHighlights profileId={profile.id} viewerId={userId} isOwner={isMe} />
          )}

          {!isBlocked && !locked && featuredPosts.length > 0 && (
            <section className="space-y-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-extrabold">Featured posts</h3>
                <span className="text-xs text-muted-foreground">{featuredPosts.length}/3</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {featuredPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      setProfileTab("posts");
                      setOpenPost(post.id);
                    }}
                    className="overflow-hidden rounded-lg"
                  >
                    <GridImage
                      path={post.image_url}
                      text={post.caption}
                      background={post.bg_gradient}
                    />
                  </button>
                ))}
              </div>
            </section>
          )}
          {!isBlocked && !locked && (
            <nav
              aria-label="Profile content"
              className="atfun-profile-tabs grid grid-cols-5 items-stretch"
            >
              <button
                type="button"
                aria-label="All posts"
                title="All posts"
                aria-pressed={profileTab === "posts"}
                onClick={() => setProfileTab("posts")}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 border-0 px-0.5 py-2 ${profileTab === "posts" ? "bg-black/10 text-black dark:bg-white/10 dark:text-white" : "text-black/75 dark:text-white/75"}`}
              >
                <Grid3X3 className="h-6 w-6 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  ALL POSTS
                </span>
              </button>
              <button
                type="button"
                aria-label="Reels"
                title="Reels"
                aria-pressed={profileTab === "reels"}
                onClick={() => setProfileTab("reels")}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 border-0 px-0.5 py-2 ${profileTab === "reels" ? "bg-white/10 text-white" : "text-white/75"}`}
              >
                <Clapperboard className="h-6 w-6 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">REELS</span>
              </button>
              <button
                type="button"
                aria-label="Reposts"
                title="Reposts"
                aria-pressed={profileTab === "reposts"}
                onClick={() => setProfileTab("reposts")}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 border-0 px-0.5 py-2 ${profileTab === "reposts" ? "bg-white/10 text-white" : "text-white/75"}`}
              >
                <Repeat2 className="h-6 w-6 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  REPOSTS
                </span>
              </button>
              <button
                type="button"
                aria-label="Pictures"
                title="Pictures"
                aria-pressed={profileTab === "pictures"}
                onClick={() => setProfileTab("pictures")}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 border-0 px-0.5 py-2 ${profileTab === "pictures" ? "bg-white/10 text-white" : "text-white/75"}`}
              >
                <ImageIcon className="h-6 w-6 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  PICTURES
                </span>
              </button>
              <button
                type="button"
                aria-label="Saved posts"
                title="Saved posts"
                onClick={() => void navigate({ to: "/saved" })}
                className="flex min-w-0 flex-col items-center justify-center gap-1 border-0 px-0.5 py-2 text-black/75 dark:text-white/75"
              >
                <Bookmark className="h-6 w-6 shrink-0" />
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  SAVED POSTS
                </span>
              </button>
            </nav>
          )}
        </div>
        {!isBlocked && locked ? (
          <div className="py-10 text-center">
            <Lock className="mx-auto h-8 w-8" />
            <p className="mt-2 font-bold">This account is private</p>
            <p className="text-sm text-muted-foreground">Follow to see their posts.</p>
          </div>
        ) : isBlocked ? (
          <p className="py-10 text-center text-muted-foreground">You blocked this account.</p>
        ) : profileTab === "reposts" && repostsLoading ? (
          <p className="py-10 text-center text-muted-foreground">Loading reposts…</p>
        ) : profileTab === "reposts" && repostsError ? (
          <p role="alert" className="py-10 text-center text-muted-foreground">
            {(repostsError as Error).message.includes("post_reposts") ||
            (repostsError as Error).message.includes("does not exist")
              ? "Reposts are not available yet. Apply database migration 0034."
              : "Couldn’t load reposts. Please try again later."}
          </p>
        ) : visiblePosts.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            {profileTab === "reels"
              ? "No Reels yet."
              : profileTab === "reposts"
                ? "No reposts yet."
                : "No posts yet."}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-0.5">
            {visiblePosts.map((p) => (
              <div key={p.id} className="group relative min-w-0">
                <button type="button" onClick={() => setOpenPost(p.id)} className="block w-full">
                  <GridImage path={p.image_url} text={p.caption} background={p.bg_gradient} />
                </button>
                <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-1 text-[11px] font-extrabold leading-none text-white shadow-sm">
                  <Eye className="h-3 w-3 stroke-[2.8]" />
                  {new Intl.NumberFormat(undefined, {
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(postViewCounts[p.id] ?? 0)}
                </span>
              </div>
            ))}
          </div>
        )}
        {!isMe && !isBlocked && (
          <ReportDialog
            open={reporting}
            onOpenChange={setReporting}
            meId={userId}
            target={{ kind: "account", userId: profile.id }}
          />
        )}
        <PeopleListDialog profileId={profile.id} kind={list} onClose={() => setList(null)} />
        <Dialog
          open={openPost !== null}
          onOpenChange={(open) => {
            if (!open) setOpenPost(null);
          }}
        >
          <DialogContent className="h-[100dvh] w-screen max-w-none rounded-none border-0 bg-black p-0 sm:rounded-none">
            <DialogTitle className="sr-only">Profile posts</DialogTitle>
            <div
              ref={viewerScroller}
              className="h-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none]"
            >
              {visiblePosts.map((post) => (
                <section
                  key={post.id}
                  className="h-full min-h-full w-full snap-start snap-always overflow-y-auto overscroll-y-contain"
                >
                  <PostCard post={post} meId={userId} immersive />
                </section>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: number | null; label: string }) {
  return (
    <div>
      <p className="font-display text-base font-extrabold leading-tight">{n ?? "—"}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
