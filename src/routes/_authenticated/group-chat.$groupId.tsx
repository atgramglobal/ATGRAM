import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Send, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/group-chat/$groupId")({
  head: () => ({ meta: [{ title: "Group chat — ATFUN" }] }),
  component: GroupChat,
});

function GroupChat() {
  const { groupId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const db = supabase as any;
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const key = ["group-messages", groupId];
  const group = useQuery({ queryKey: ["group", groupId], queryFn: async () => {
    const { data, error } = await db.from("group_conversations").select("*").eq("id", groupId).single();
    if (error) throw error; return data;
  }});
  const messages = useQuery({ queryKey: key, queryFn: async () => {
    const { data, error } = await db.from("group_messages").select("*").eq("conversation_id", groupId).order("created_at");
    if (error) throw error; return data ?? [];
  }});
  const members = useQuery({ queryKey: ["group-members", groupId], queryFn: async () => {
    const { data, error } = await db.from("group_members").select("user_id,role").eq("conversation_id", groupId);
    if (error) throw error; return data ?? [];
  }});
  useEffect(() => {
    const channel = supabase.channel("group-chat-" + groupId)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_messages", filter: "conversation_id=eq." + groupId }, (payload) => {
        const message = payload.new as any;
        qc.setQueryData<any[]>(key, (old = []) => old.some((m) => m.id === message.id) ? old : [...old, message]);
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [groupId, qc]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.data?.length]);
  async function send(e: React.FormEvent) {
    e.preventDefault(); const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const { data, error } = await db.from("group_messages").insert({ conversation_id: groupId, sender_id: userId, body: text }).select().single();
      if (error) throw error;
      setBody(""); qc.setQueryData<any[]>(key, (old = []) => old.some((m) => m.id === data.id) ? old : [...old, data]);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Message could not be sent."); }
    finally { setSending(false); }
  }
  if (group.isError || messages.isError) return <div role="alert" className="space-y-3 py-10 text-center"><p>This group conversation couldn't load.</p><Button variant="outline" onClick={() => { void group.refetch(); void messages.refetch(); void members.refetch(); }}>Try again</Button></div>;
  return <div className="flex h-[calc(100vh-11rem)] flex-col md:h-[calc(100vh-5rem)]">
    <header className="flex items-center gap-3 border-b-2 border-ink pb-3"><Link to="/groups" className="font-bold text-primary">←</Link><span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary"><Users/></span><div className="min-w-0 flex-1"><h1 className="truncate font-bold">{group.data?.title ?? "Group chat"}</h1><p className="text-xs text-muted-foreground">{members.data?.length ?? 0} members</p></div></header>
    <div className="flex-1 space-y-2 overflow-y-auto py-4">
      {messages.isLoading && <p className="text-center text-sm text-muted-foreground">Loading messages…</p>}
      {messages.data?.length === 0 && <p className="text-center text-sm text-muted-foreground">Start the conversation 👋</p>}
      {messages.data?.map((m: any) => <div key={m.id} className={cn("flex", m.sender_id === userId ? "justify-end" : "justify-start")}><div className={cn("max-w-[82%] rounded-2xl border-2 border-ink px-4 py-2", m.sender_id === userId ? "bg-brand text-on-brand" : "bg-card")}><p className="whitespace-pre-wrap break-words text-sm">{m.body}</p><p className="mt-1 text-right text-[10px] opacity-70">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p></div></div>)}
      <div ref={bottom}/>
    </div>
    <form onSubmit={send} className="flex gap-2"><input value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder="Message the group…" className="min-w-0 flex-1 rounded-full border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"/><button disabled={!body.trim() || sending} aria-label="Send group message" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-brand text-on-brand shadow-pop disabled:opacity-50"><Send className="h-5 w-5"/></button></form>
  </div>;
}
