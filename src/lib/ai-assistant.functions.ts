import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const AI_DAILY_MESSAGE_LIMIT = 50;

const input = z.object({
  conversationId: z.string().uuid().nullable(),
  text: z.string().trim().min(1).max(4000),
});

export const sendAiMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const fail = (error: string, conversationId: string | null = data.conversationId) => ({
      conversationId,
      reply: null as string | null,
      error,
    });

    const { data: state } = await supabase.from("ai_gateway_state").select("blocked").maybeSingle();
    if (state?.blocked) return fail("ATFUN AI is temporarily unavailable. Please try again later.");

    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("ai_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("role", "user")
      .gte("created_at", since.toISOString());
    if ((count ?? 0) >= AI_DAILY_MESSAGE_LIMIT)
      return fail(
        `You've reached today's limit of ${AI_DAILY_MESSAGE_LIMIT} ATFUN AI messages. It resets at midnight UTC.`,
      );

    let conversationId = data.conversationId;
    if (!conversationId) {
      const { data: conv, error } = await supabase
        .from("ai_conversations")
        .insert({ user_id: userId, title: data.text.slice(0, 60) })
        .select("id")
        .single();
      if (error) return fail("Couldn't start a new chat.", null);
      conversationId = conv.id;
    }
    const { error: insErr } = await supabase
      .from("ai_messages")
      .insert({
        conversation_id: conversationId,
        user_id: userId,
        role: "user",
        content: data.text,
      });
    if (insErr) return fail("Couldn't save your message.", conversationId);

    const { data: rows, error: histErr } = await supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (histErr) return fail("Couldn't load this chat.", conversationId);
    const history = (rows ?? [])
      .reverse()
      .map((r) => ({ role: r.role as "user" | "assistant", content: r.content }));

    const { askAssistant } = await import("./ai-assistant.server");
    const result = await askAssistant(getRequest(), history);
    if (!result.text) return fail(result.error ?? "ATFUN AI couldn't answer.", conversationId);

    const { error: saveErr } = await supabase
      .from("ai_messages")
      .insert({
        conversation_id: conversationId,
        user_id: userId,
        role: "assistant",
        content: result.text,
      });
    if (saveErr) console.error("ai reply save failed", saveErr.message);
    await supabase
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId);
    return { conversationId, reply: result.text, error: null as string | null };
  });
