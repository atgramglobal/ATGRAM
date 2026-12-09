import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Bot, Copy, ImagePlus, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { sendAiMessage } from "@/lib/ai-assistant.functions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Msg = { id: string; role: "user" | "assistant"; content: string };

const STARTERS = [
  "Write 3 captions for a sunset rooftop photo",
  "Suggest 5 post ideas for an art and design page",
  "Give me a fun question to ask my followers",
  "How can I grow my audience honestly?",
];

function captionsIn(text: string) {
  return text
    .split("\n")
    .map((l) => l.match(/^\s*(?:[-*\d.]+\s*)?\**Caption:?\**\s*(.+)$/i)?.[1]?.trim())
    .filter((c): c is string => !!c);
}

export function AiChat({ userId, threadId }: { userId: string; threadId: string | null }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const send = useServerFn(sendAiMessage);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const threads = useQuery({
    queryKey: ["ai-threads", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_conversations")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
  const messages = useQuery({
    queryKey: ["ai-messages", threadId],
    enabled: !!threadId,
    queryFn: async () => {
      if (!threadId) return [];
      const { data, error } = await supabase
        .from("ai_messages")
        .select("id, role, content")
        .eq("conversation_id", threadId)
        .order("created_at");
      if (error) throw error;
      return data as Msg[];
    },
  });

  const list: Msg[] = [
    ...(messages.data ?? []),
    ...(pending ? [{ id: "pending", role: "user" as const, content: pending }] : []),
  ];
  useEffect(() => {
    inputRef.current?.focus();
  }, [threadId, pending]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [list.length]);

  async function submit(value = text) {
    const v = value.trim();
    if (!v || pending) return;
    setText("");
    setError(null);
    setPending(v);
    try {
      const res = await send({ data: { conversationId: threadId, text: v } });
      if (res.error) {
        setError(res.error);
        if (!threadId) setText(v);
      }
      if (res.conversationId) {
        await qc.invalidateQueries({ queryKey: ["ai-messages", res.conversationId] });
        qc.invalidateQueries({ queryKey: ["ai-threads", userId] });
        if (res.conversationId !== threadId)
          navigate({ to: "/ai/$threadId", params: { threadId: res.conversationId } });
      }
    } catch {
      setError("Couldn't reach ATFUN AI. Check your connection and try again.");
      setText(v);
    } finally {
      setPending(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this chat?")) return;
    const { error } = await supabase.from("ai_conversations").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["ai-threads", userId] });
    if (id === threadId) navigate({ to: "/ai" });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-primary-foreground">
          <Bot className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-extrabold">ATFUN AI</h1>
          <p className="text-xs text-muted-foreground">
            Answers, captions and post ideas. AI can make mistakes.
          </p>
        </div>
        <Button asChild variant="popOutline" size="sm">
          <Link to="/ai">
            <Plus className="h-4 w-4" /> New
          </Link>
        </Button>
      </div>

      {!!threads.data?.length && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {threads.data.map((t) => (
            <div
              key={t.id}
              className={cn(
                "flex shrink-0 items-center rounded-full border-2 border-ink text-sm",
                t.id === threadId && "border-primary bg-accent",
              )}
            >
              <Link
                to="/ai/$threadId"
                params={{ threadId: t.id }}
                className="max-w-[12rem] truncate py-1.5 pl-3 pr-1"
              >
                {t.title}
              </Link>
              <button
                onClick={() => remove(t.id)}
                aria-label={`Delete chat ${t.title}`}
                className="p-1.5 pr-2 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="min-h-[40vh] space-y-4 rounded-3xl border-2 border-ink bg-card p-4">
        {!threadId && !pending && (
          <div className="grid gap-2 sm:grid-cols-2">
            {STARTERS.map((s) => (
              <button
                key={s}
                onClick={() => submit(s)}
                className="rounded-2xl border-2 border-ink p-3 text-left text-sm hover:border-primary"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {threadId && messages.isLoading && (
          <div className="h-20 animate-pulse rounded-2xl bg-muted" />
        )}
        {list.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "user" && "justify-end")}>
            {m.role === "user" ? (
              <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-primary-foreground">
                {m.content}
              </p>
            ) : (
              <div className="max-w-full space-y-2">
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {m.content.replace(/\*\*/g, "")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      navigator.clipboard.writeText(m.content).then(() => toast.success("Copied"))
                    }
                  >
                    <Copy className="h-4 w-4" /> Copy
                  </Button>
                  {captionsIn(m.content)
                    .slice(0, 4)
                    .map((c, i) => (
                      <Button key={i} asChild variant="popOutline" size="sm">
                        <Link
                          to="/new"
                          search={{ caption: c.replace(/\*\*/g, "").replace(/^["“]|["”]$/g, "") }}
                        >
                          <ImagePlus className="h-4 w-4" /> Use caption {i + 1}
                        </Link>
                      </Button>
                    ))}
                </div>
              </div>
            )}
          </div>
        ))}
        {pending && (
          <p className="animate-pulse text-sm text-muted-foreground">ATFUN AI is thinking…</p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border-2 border-destructive p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-end gap-2"
      >
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Ask ATFUN AI…"
          rows={2}
          maxLength={4000}
          className="flex-1 resize-none rounded-2xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary"
        />
        <Button
          variant="pop"
          size="icon"
          className="h-12 w-12"
          disabled={!text.trim() || !!pending}
          aria-label="Send"
        >
          <Send className="h-5 w-5" />
        </Button>
      </form>
    </div>
  );
}
