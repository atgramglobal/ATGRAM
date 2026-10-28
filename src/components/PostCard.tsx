import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Flag, Heart, MessageCircle, Trash2, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { timeAgo, useMediaUrl, type Profile } from "@/lib/atgram";
import { UserAvatar } from "./UserAvatar";
import { ReportDialog } from "./ReportDialog";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { publishShare } from "@/lib/sharing";

export type PostRow = {
  id: string;
  user_id: string;
  image_url: string;
  caption: string | null;
  alt_text?: string | null;
  created_at: string;
  profiles: Profile | null;
  likes: { user_id: string }[];
  comments: { count: number }[];
};

export const POST_SELECT = "*, profiles!posts_user_id_fkey(*), likes(user_id), comments(count)";

export function PostCard({ post, meId }: { post: PostRow; meId: string }) {
  const qc = useQueryClient();
  const { data: img } = useMediaUrl(post.image_url);
  const [showComments, setShowComments] = useState(false);
  const [reporting, setReporting] = useState(false);
  const liked = post.likes.some((l) => l.user_id === meId);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const isLiked = optimistic ?? liked;
  const likeCount = post.likes.length + (optimistic === null ? 0 : optimistic === liked ? 0 : optimistic ? 1 : -1);
  const commentCount = post.comments[0]?.count ?? 0;

  const toggleLike = useMutation({
    mutationFn: async (next: boolean) => {
      const q = next
        ? supabase.from("likes").insert({ post_id: post.id, user_id: meId })
        : supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", meId);
      const { error } = await q;
      if (error) throw error;
    },
    onMutate: (next) => setOptimistic(next),
    onError: () => setOptimistic(null),
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: ["posts"] });
      setOptimistic(null);
    },
  });

  async function remove() {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["posts"] });
  }

  return (
    <article className="overflow-hidden rounded-3xl border-2 border-ink bg-card shadow-pop-lg">
      <div className="flex items-center gap-3 p-3">
        {post.profiles && (
          <Link to="/u/$username" params={{ username: post.profiles.username }} className="flex items-center gap-3">
            <UserAvatar profile={post.profiles} size={38} ring />
            <span className="font-bold">{post.profiles.username}</span>
          </Link>
        )}
        <span className="text-sm text-muted-foreground">· {timeAgo(post.created_at)}</span>
        {post.user_id === meId && (
          <button onClick={remove} className="ml-auto p-1 text-muted-foreground hover:text-destructive" aria-label="Delete post">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        {post.user_id !== meId && (
          <button onClick={() => setReporting(true)} className="ml-auto p-1 text-muted-foreground hover:text-destructive" aria-label="Report post">
            <Flag className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="aspect-square w-full border-y-2 border-ink bg-muted" onDoubleClick={() => !isLiked && toggleLike.mutate(true)}>
        {img && <img src={img} alt={post.alt_text || post.caption || "Post"} className="h-full w-full object-cover" loading="lazy" decoding="async" />}
      </div>
      <div className="space-y-2 p-3">
        <div className="flex items-center gap-4">
          {post.user_id === meId && <Button variant="ghost" size="icon" aria-label="Share post" onClick={() => publishShare({ ownerId: meId, kind: "post", targetId: post.id, title: `Post by @${post.profiles?.username ?? "member"} — ATGRAM`, description: post.caption || post.alt_text || "A photo shared on ATGRAM." }).catch((e: Error) => toast.error(e.message))}><Share2 className="h-5 w-5" /></Button>}
          <button onClick={() => toggleLike.mutate(!isLiked)} aria-label={isLiked ? "Unlike" : "Like"} className="transition-transform active:scale-125">
            <Heart className={cn("h-7 w-7", isLiked && "fill-primary text-primary")} />
          </button>
          <button onClick={() => setShowComments((s) => !s)} aria-label="Comments">
            <MessageCircle className="h-7 w-7" />
          </button>
        </div>
        <p className="text-sm font-bold">{likeCount} {likeCount === 1 ? "like" : "likes"}</p>
        {post.caption && (
          <p className="text-sm"><span className="font-bold">{post.profiles?.username}</span> {post.caption}</p>
        )}
        <button onClick={() => setShowComments((s) => !s)} className="text-sm text-muted-foreground">
          {showComments ? "Hide comments" : commentCount ? `View all ${commentCount} comments` : "Add a comment"}
        </button>
        {showComments && <Comments postId={post.id} meId={meId} />}
      </div>
      {post.user_id !== meId && (
        <ReportDialog open={reporting} onOpenChange={setReporting} meId={meId} target={{ kind: "post", postId: post.id }} />
      )}
    </article>
  );
}

function Comments({ postId, meId }: { postId: string; meId: string }) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const { data } = useQuery({
    queryKey: ["comments", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("*, profiles(username)")
        .eq("post_id", postId)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("comments").insert({ post_id: postId, user_id: meId, body: body.trim() });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["comments", postId] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-2">
      {data?.map((c) => (
        <p key={c.id} className="text-sm">
          <span className="font-bold">{c.profiles?.username}</span> {c.body}
          <span className="ml-2 text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
        </p>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) add.mutate();
        }}
        className="flex gap-2"
      >
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment…"
          maxLength={1000}
          className="flex-1 rounded-full border-2 border-ink bg-background px-4 py-2 text-sm outline-none focus:border-primary"
        />
        <button disabled={!body.trim() || add.isPending} className="font-bold text-primary disabled:opacity-40">Post</button>
      </form>
    </div>
  );
}
