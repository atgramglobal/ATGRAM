import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const AI_DAILY_MESSAGE_LIMIT = 50;

const languageSchema = z
  .enum([
    "auto",
    "English",
    "Kiswahili",
    "French",
    "Spanish",
    "Arabic",
    "Portuguese",
    "German",
    "Hindi",
    "Chinese",
    "Japanese",
  ])
  .default("auto");

const input = z.object({
  conversationId: z.string().uuid().nullable(),
  text: z.string().trim().min(1).max(4000),
  language: languageSchema,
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
    const { error: insErr } = await supabase.from("ai_messages").insert({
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
    const result = await askAssistant(getRequest(), history, data.language);
    if (!result.text) return fail(result.error ?? "ATFUN AI couldn't answer.", conversationId);

    const { error: saveErr } = await supabase.from("ai_messages").insert({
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

export const regenerateAiResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ conversationId: z.string().uuid(), language: languageSchema }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: rows, error } = await supabase
      .from("ai_messages")
      .select("id, role, content")
      .eq("conversation_id", data.conversationId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error || !rows?.length) {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: "Couldn't load this response. Please try again.",
      };
    }
    const latest = rows[0];
    if (latest.role !== "assistant") {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: "There is no assistant response to regenerate yet.",
      };
    }
    const history = rows
      .slice(1)
      .reverse()
      .map((r) => ({
        role: r.role as "user" | "assistant",
        content: r.content,
      }));
    if (!history.length || history[history.length - 1].role !== "user") {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: "The previous question could not be found.",
      };
    }
    const { data: state } = await supabase.from("ai_gateway_state").select("blocked").maybeSingle();
    if (state?.blocked) {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: "ATFUN AI is temporarily unavailable. Please try again later.",
      };
    }
    const { askAssistant } = await import("./ai-assistant.server");
    const result = await askAssistant(getRequest(), history, data.language);
    if (!result.text) {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: result.error ?? "ATFUN AI couldn't regenerate this answer.",
      };
    }
    const { error: updateError } = await supabase
      .from("ai_messages")
      .update({ content: result.text })
      .eq("id", latest.id)
      .eq("conversation_id", data.conversationId)
      .eq("user_id", userId);
    if (updateError) {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: "Couldn't save the regenerated answer.",
      };
    }
    await supabase
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", data.conversationId);
    return {
      conversationId: data.conversationId,
      reply: result.text,
      error: null as string | null,
    };
  });

export const editAiMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        conversationId: z.string().uuid(),
        messageId: z.string().uuid(),
        text: z.string().trim().min(1).max(4000),
        language: languageSchema,
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const fail = (error: string) => ({
      conversationId: data.conversationId,
      reply: null as string | null,
      error,
    });
    const { data: conversation } = await supabase
      .from("ai_conversations")
      .select("id")
      .eq("id", data.conversationId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!conversation) return fail("This conversation could not be found.");

    const { data: target, error: targetError } = await supabase
      .from("ai_messages")
      .select("id, role, created_at")
      .eq("id", data.messageId)
      .eq("conversation_id", data.conversationId)
      .eq("user_id", userId)
      .maybeSingle();
    if (targetError || !target || target.role !== "user")
      return fail("That message cannot be edited.");

    const { data: state } = await supabase.from("ai_gateway_state").select("blocked").maybeSingle();
    if (state?.blocked) return fail("ATFUN AI is temporarily unavailable. Please try again later.");

    const { error: deleteError } = await supabase
      .from("ai_messages")
      .delete()
      .eq("conversation_id", data.conversationId)
      .eq("user_id", userId)
      .gt("created_at", target.created_at);
    if (deleteError) return fail("Couldn't update the conversation. Please try again.");

    const { error: updateError } = await supabase
      .from("ai_messages")
      .update({ content: data.text })
      .eq("id", target.id)
      .eq("conversation_id", data.conversationId)
      .eq("user_id", userId);
    if (updateError) return fail("Couldn't save your edited message.");

    const { data: rows, error: historyError } = await supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", data.conversationId)
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(30);
    if (historyError) return fail("Couldn't prepare the updated conversation.");

    const history = (rows ?? []).map((row) => ({
      role: row.role as "user" | "assistant",
      content: row.content,
    }));
    const { askAssistant } = await import("./ai-assistant.server");
    const result = await askAssistant(getRequest(), history, data.language);
    if (!result.text) return fail(result.error ?? "ATFUN AI couldn't answer the edited message.");

    const { error: saveError } = await supabase.from("ai_messages").insert({
      conversation_id: data.conversationId,
      user_id: userId,
      role: "assistant",
      content: result.text,
    });
    if (saveError) return fail("The new answer couldn't be saved. Please try again.");
    await supabase
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", data.conversationId)
      .eq("user_id", userId);
    return {
      conversationId: data.conversationId,
      reply: result.text,
      error: null as string | null,
    };
  });
