import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Props = {
  senderId: string;
  recipientId?: string;
  conversationId?: string;
};

export function ScheduledMessagesPanel({ senderId, recipientId, conversationId }: Props) {
  const db = supabase as any;
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [scheduledFor, setScheduledFor] = useState(() => {
    const date = new Date(Date.now() + 5 * 60 * 1000);
    date.setSeconds(0, 0);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  });
  const qc = useQueryClient();
  const key = ["scheduled-messages", senderId, recipientId ?? conversationId];
  const scheduled = useQuery({
    queryKey: key,
    enabled: open,
    refetchInterval: 30000,
    queryFn: async () => {
      let request = db
        .from("scheduled_messages")
        .select("id,body,scheduled_for,status")
        .eq("sender_id", senderId)
        .eq("status", "pending")
        .order("scheduled_for");
      request = recipientId
        ? request.eq("recipient_id", recipientId)
        : request.eq("conversation_id", conversationId!);
      const { data, error } = await request;
      if (error) throw error;
      return data ?? [];
    },
  });

  async function schedule(event: React.FormEvent) {
    event.preventDefault();
    const when = new Date(scheduledFor);
    if (!body.trim() || Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 60000) {
      toast.error("Choose a message and a time at least one minute from now.");
      return;
    }
    if (when.getTime() > Date.now() + 30 * 24 * 60 * 60 * 1000) {
      toast.error("Messages can be scheduled up to 30 days ahead.");
      return;
    }
    const { error } = await supabase.from("scheduled_messages").insert({
      sender_id: senderId,
      recipient_id: recipientId ?? null,
      conversation_id: conversationId ?? null,
      body: body.trim(),
      scheduled_for: when.toISOString(),
    });
    if (error) {
      toast.error(error.message || "Message could not be scheduled.");
      return;
    }
    setBody("");
    await qc.invalidateQueries({ queryKey: key });
    toast.success("Message scheduled.");
  }

  async function cancel(id: string) {
    const { error } = await supabase
      .from("scheduled_messages")
      .delete()
      .eq("id", id)
      .eq("sender_id", senderId);
    if (error) {
      toast.error("Scheduled message could not be cancelled.");
      return;
    }
    await qc.invalidateQueries({ queryKey: key });
    toast.success("Scheduled message cancelled.");
  }

  return (
    <section className="border-b border-ink/20 py-2">
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen((value) => !value)}>
        <CalendarClock className="mr-2 h-4 w-4" />
        {open ? "Hide scheduled messages" : "Schedule a message"}
      </Button>
      {open && (
        <div className="space-y-3 px-1 pb-2">
          <form onSubmit={schedule} className="space-y-2">
            <Input
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Write a text message to send later"
              maxLength={2000}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="datetime-local"
                value={scheduledFor}
                onChange={(event) => setScheduledFor(event.target.value)}
                className="min-w-0 flex-1"
              />
              <Button type="submit" size="sm" disabled={!body.trim()}>
                Schedule
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Text only · Up to 30 days ahead. Delivery runs automatically when the database
              scheduler is enabled.
            </p>
          </form>
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase">Pending messages</h3>
            {scheduled.isLoading ? (
              <p className="text-xs text-muted-foreground">Loading…</p>
            ) : (scheduled.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No pending scheduled messages.</p>
            ) : (
              (scheduled.data ?? []).map(
                (item: { id: string; body: string; scheduled_for: string }) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-lg border border-ink/20 p-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{item.body}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(item.scheduled_for).toLocaleString()}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Cancel scheduled message"
                      onClick={() => void cancel(item.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ),
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
}
