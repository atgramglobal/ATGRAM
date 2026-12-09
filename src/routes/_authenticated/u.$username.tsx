import { createFileRoute, Link } from "@tanstack/react-router";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type Profile, useBlockedIds, useMutedIds } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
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
  Bell,
  Clapperboard,
  Globe,
  Grid3X3,
  Lock,
  MapPin,
  MoreHorizontal,
  Repeat2,
  Share2,
  BookmarkPlus,
  Trash2,
  X,
} from "lucide-react";
import { useMediaUrl } from "@/lib/atfun";
import { FollowRequests } from "@/components/FollowRequests";
import { PeopleListDialog } from "@/components/PeopleListDialog";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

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
  return (
    <div className="h-32 bg-muted">
      {url && <img src={url} alt="Cover photo" className="h-full w-full object-cover" />}
    </div>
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
      className="flex w-[76px] shrink-0 flex-col items-center gap-1.5"
      aria-label={`View highlight ${item.title}`}
    >
      <span className="flex h-[66px] w-[66px] items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-accent">
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <BookmarkPlus className="h-6 w-6" />
        )}
      </span>
      <span className="w-full truncate text-center text-[11px] font-semibold">{item.title}</span>
    </button>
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
  const { data: highlights = [] } = useQuery({
    queryKey: ["story-highlights", profileId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("story_highlights")
        .select("*")
        .eq("user_id", profileId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as HighlightRow[];
    },
  });
  const { data: selectedUrl } = useMediaUrl(selected?.media_path);
  async function remove(item: HighlightRow) {
    if (!isOwner || !confirm(`Remove "${item.title}" from highlights?`)) return;
    const { error } = await supabase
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
  if (highlights.length === 0) return null;
  return (
    <>
      <section aria-label="Story highlights" className="flex gap-3 overflow-x-auto py-1">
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
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogTitle>{selected?.title}</DialogTitle>
          {selectedUrl && selected?.media_type === "video" ? (
            <video
              src={selectedUrl}
              controls
              playsInline
              className="max-h-[70dvh] w-full rounded-xl"
            />
          ) : selectedUrl ? (
            <img
              src={selectedUrl}
              alt={selected?.title ?? "Story highlight"}
              className="max-h-[70dvh] w-full rounded-xl object-contain"
            />
          ) : (
            <p>Loading highlight…</p>
          )}
          {isOwner && selected && (
            <Button variant="destructive" onClick={() => void remove(selected)}>
              <Trash2 className="mr-2 h-4 w-4" />
              Remove highlight
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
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
  const qc = useQueryClient();
  const [openPost, setOpenPost] = useState<string | null>(null);
  const [profileShareOpen, setProfileShareOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<"posts" | "reels" | "reposts">("posts");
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
      for (const result of [posts, followers, following, amFollowing, requested])
        if (result.error) throw result.error;
      return {
        profile: p as Profile,
        posts: (posts.data ?? []) as unknown as PostRow[],
        followers: followers.count ?? 0,
        following: following.count ?? 0,
        amFollowing: !!amFollowing.data,
        requested: !!requested.data,
      };
    },
  });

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
  } = useQuery({
    queryKey: ["profile-reposts", data?.profile.id],
    enabled: !!data?.profile.id && profileTab === "reposts",
    queryFn: async () => {
      const { data: repostRows, error: repostError } = await supabase
        .from("post_reposts")
        .select("post_id,created_at")
        .eq("user_id", data!.profile.id)
        .order("created_at", { ascending: false });
      if (repostError) throw repostError;
      const ids = (repostRows ?? []).map((row) => row.post_id);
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
  const visiblePosts = useMemo(
    () =>
      profileTab === "reels"
        ? (data?.posts ?? []).filter((post) =>
            /\.(mp4|webm|mov)(?:[?#].*)?$/i.test(post.image_url ?? ""),
          )
        : profileTab === "reposts"
          ? repostedPosts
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
    <div className="atfun-profile w-full space-y-4 font-sans tracking-normal">
      <header className="flex items-center justify-between gap-3 py-1">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/feed" aria-label="Back to Home" className="shrink-0 p-1">
            <ArrowLeft className="h-7 w-7" />
          </Link>
          <h1 className="truncate text-xl font-extrabold">{profile.username}</h1>
          <VerifiedBadge verified={profile.is_verified} size={19} />
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link to="/notifications" aria-label="Notifications" className="p-1">
            <Bell className="h-6 w-6" />
          </Link>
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
              aria-label="Share profile"
              onClick={() => setProfileShareOpen(true)}
            >
              <MoreHorizontal className="h-6 w-6" />
            </Button>
          )}
        </div>
      </header>

      <ProfileShareDialog
        open={profileShareOpen}
        onOpenChange={setProfileShareOpen}
        profile={profile}
        meId={userId}
      />
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 justify-around gap-2 text-center">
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
          <div className="shrink-0">
            <UserAvatar profile={profile} size={112} ring />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            {profile.display_name || profile.username}
            {profile.is_private && <Lock className="h-4 w-4" aria-label="Private account" />}
          </h2>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          {profile.bio && <p className="whitespace-pre-line text-sm leading-snug">{profile.bio}</p>}
          {profile.location && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {profile.location}
            </span>
          )}
          {site && (
            <a
              href={site}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="flex items-center gap-1 text-sm font-semibold text-primary"
            >
              <Globe className="h-4 w-4" />
              {profile.website}
            </a>
          )}
          {!!profile.interests?.length && (
            <div className="flex flex-wrap gap-2 pt-1">
              {profile.interests.map((i) => (
                <span key={i} className="text-sm font-semibold text-primary">
                  #{i}
                </span>
              ))}
            </div>
          )}
        </div>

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
              <span className="font-semibold text-foreground">{mutualFollowers[0]?.username}</span>
              {mutualFollowers.length > 1 ? `, ${mutualFollowers[1]?.username}` : ""}
              {mutualFollowers.length > 2 ? " and others" : ""}
            </p>
          </div>
        )}
        <div className="flex gap-2">
          {isMe ? (
            <>
              <Button asChild variant="secondary" className="flex-1">
                <Link to="/settings">Edit profile</Link>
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
      {!isBlocked && !locked && (
        <StoryHighlights profileId={profile.id} viewerId={userId} isOwner={isMe} />
      )}

      {!isBlocked && !locked && (
        <nav aria-label="Profile content" className="grid grid-cols-3 border-y border-border">
          <button
            type="button"
            aria-label="Posts"
            aria-pressed={profileTab === "posts"}
            onClick={() => setProfileTab("posts")}
            className={`flex justify-center border-b-2 py-3 ${profileTab === "posts" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            <Grid3X3 className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-label="Reels"
            aria-pressed={profileTab === "reels"}
            onClick={() => setProfileTab("reels")}
            className={`flex justify-center border-b-2 py-3 ${profileTab === "reels" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            <Clapperboard className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-label="Reposts"
            aria-pressed={profileTab === "reposts"}
            onClick={() => setProfileTab("reposts")}
            className={`flex justify-center border-b-2 py-3 ${profileTab === "reposts" ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            <Repeat2 className="h-6 w-6" />
          </button>
        </nav>
      )}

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
            <button key={p.id} onClick={() => setOpenPost(p.id)}>
              <GridImage path={p.image_url} text={p.caption} background={p.bg_gradient} />
            </button>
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
  );
}

function Stat({ n, label }: { n: number | null; label: string }) {
  return (
    <div>
      <p className="font-display text-xl font-extrabold">{n ?? "—"}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
