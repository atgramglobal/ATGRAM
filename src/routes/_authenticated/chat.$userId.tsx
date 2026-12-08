import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type Profile } from "@/lib/atgram";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/utils";
import { ChatsHubNav } from "@/components/ChatsHubNav";

export const Route = createFileRoute("/_authenticated/chat/$userId")({
  head: () => ({ meta: [{ title: "Chat — ATFUN" }, { name: "description", content: "Direct message on ATFUN." }, { property: "og:title", content: "Chat — ATFUN" }, { property: "og:description", content: "Direct message on ATFUN." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Chat,
});

type Msg = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };

function Chat() {
  const { userId: otherId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const key = ["chat", userId, otherId];

  const other = useQuery({
    queryKey: ["profile-id", otherId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", otherId).maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });
  const msgs = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`and(sender_id.eq.${userId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${userId})`)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Msg[];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`chat-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as Msg;
        const relevant =
          (m.sender_id === otherId && m.recipient_id === userId) || (m.sender_id === userId && m.recipient_id === otherId);
        if (!relevant) return;
        qc.setQueryData<Msg[]>(key, (old = []) => (old.some((x) => x.id === m.id) ? old : [...old, m]));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, otherId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.data?.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending || otherId === userId) return;
    setSending(true);
    try {
      const { data, error } = await supabase.from("messages").insert({ sender_id: userId, recipient_id: otherId, body: text }).select().single();
      if (error) throw error;
      setBody("");
      qc.setQueryData<Msg[]>(key, (old = []) => (old.some((x) => x.id === data.id) ? old : [...old, data as Msg]));
      void qc.invalidateQueries({ queryKey: ["inbox"] });
    } catch (error) {
      const e = error as { code?: string; message?: string };
      toast.error(e.code === "42501" ? "You can't message this person." : e.message || "Message could not be sent.");
    } finally { setSending(false); }
  }

  if (other.isError || msgs.isError) return <div role="alert" className="space-y-3 py-10 text-center"><p>This conversation couldn’t load.</p><Button variant="outline" onClick={() => { void other.refetch(); void msgs.refetch(); }}>Try again</Button></div>;

  return (
    <div className="flex h-[calc(100vh-11rem)] flex-col md:h-[calc(100vh-5rem)]">
      <ChatsHubNav/>
      <div className="flex items-center gap-3 border-b-2 border-ink pb-3">
        <Link to="/inbox" className="font-bold text-primary">←</Link>
        {other.data && (
          <Link to="/u/$username" params={{ username: other.data.username }} className="flex items-center gap-3">
            <UserAvatar profile={other.data} size={40} ring />
            <span className="font-bold">{other.data.username}</span>
          </Link>
        )}
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto py-4">
        {msgs.data?.length === 0 && <p className="text-center text-sm text-muted-foreground">Say hi 👋</p>}
        {msgs.data?.map((m) => (
          <div key={m.id} className={cn("flex", m.sender_id === userId ? "justify-end" : "justify-start")}>
            <p
              className={cn(
                "max-w-[75%] whitespace-pre-wrap break-words rounded-3xl border-2 border-ink px-4 py-2 text-sm",
                m.sender_id === userId ? "bg-brand text-on-brand" : "bg-card",
              )}
            >
              {m.body}
            </p>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message…"
          maxLength={2000}
          className="flex-1 rounded-full border-2 border-ink bg-card px-5 py-3 outline-none focus:border-primary"
        />
        <button disabled={!body.trim() || sending || otherId === userId} className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-brand text-on-brand shadow-pop disabled:opacity-50" aria-label="Send">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
