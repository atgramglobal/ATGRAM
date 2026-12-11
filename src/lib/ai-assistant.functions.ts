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

const attachmentSchema = z.object({
  path: z.string().min(1).max(500),
  name: z.string().min(1).max(180),
  mimeType: z.string().max(150),
  size: z
    .number()
    .int()
    .nonnegative()
    .max(20 * 1024 * 1024),
  kind: z.enum(["image", "pdf", "text", "video", "video-frame", "other"]),
});
function splitStoredAttachments(content: string) {
  const marker = "\\n\\n<ATFUN_ATTACHMENTS>";
  const start = content.lastIndexOf(marker);
  const endTag = "</ATFUN_ATTACHMENTS>";
  if (start < 0 || !content.endsWith(endTag))
    return { text: content, attachments: [] as z.infer<typeof attachmentSchema>[] };
  try {
    const raw = content.slice(start + marker.length, -endTag.length);
    return {
      text: content.slice(0, start).trimEnd(),
      attachments: z.array(attachmentSchema).parse(JSON.parse(raw)),
    };
  } catch {
    return { text: content, attachments: [] as z.infer<typeof attachmentSchema>[] };
  }
}
const input = z
  .object({
    conversationId: z.string().uuid().nullable(),
    text: z.string().trim().max(4000).default(""),
    attachments: z.array(attachmentSchema).max(20).default([]),
    language: languageSchema,
  })
  .refine(
    (value) => value.text.length > 0 || value.attachments.length > 0,
    "Write a message or attach a file.",
  );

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
        .insert({
          user_id: userId,
          title: (data.text || data.attachments.map((file) => file.name).join(", ")).slice(0, 60),
        })
        .select("id")
        .single();
      if (error) return fail("Couldn't start a new chat.", null);
      conversationId = conv.id;
    }
    const { error: insErr } = await supabase.from("ai_messages").insert({
      conversation_id: conversationId,
      user_id: userId,
      role: "user",
      content:
        data.text +
        (data.attachments.length
          ? `\\n\\n<ATFUN_ATTACHMENTS>${JSON.stringify(data.attachments)}</ATFUN_ATTACHMENTS>`
          : ""),
    });
    if (insErr) return fail("Couldn't save your message.", conversationId);

    const { data: rows, error: histErr } = await supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (histErr) return fail("Couldn't load this chat.", conversationId);
    const history = await Promise.all(
      (rows ?? []).reverse().map(async (row) => {
        const parsed = splitStoredAttachments(row.content);
        if (row.role !== "user" || !parsed.attachments.length)
          return { role: row.role as "user" | "assistant", content: parsed.text };
        const parts: Array<Record<string, unknown>> = [
          { type: "text", text: parsed.text || "Please inspect the attached files." },
        ];
        for (const attachment of parsed.attachments) {
          if (!attachment.path.startsWith(`${userId}/ai-attachments/`)) continue;
          const { data: signed, error: signedError } = await supabase.storage
            .from("media")
            .createSignedUrl(attachment.path, 60 * 15);
          if (signedError || !signed?.signedUrl) continue;
          if (attachment.kind === "image" || attachment.kind === "video-frame") {
            parts.push({ type: "image", image: signed.signedUrl });
          } else if (attachment.kind === "pdf") {
            parts.push({
              type: "file",
              data: signed.signedUrl,
              mediaType: "application/pdf",
              filename: attachment.name,
            });
          } else if (attachment.kind === "text") {
            const response = await fetch(signed.signedUrl);
            if (response.ok) {
              const fileText = (await response.text()).slice(0, 30000);
              parts.push({
                type: "text",
                text: `\\n\\nContents of ${attachment.name}:\\n${fileText}`,
              });
            }
          } else if (attachment.kind === "video") {
            parts.push({
              type: "text",
              text: `\\n[Video attached: ${attachment.name}. The model is given sampled frames from this video where available.]`,
            });
          } else {
            parts.push({
              type: "text",
              text: `\\n[Attached file: ${attachment.name} (${attachment.mimeType}); this format is stored but not directly readable by the assistant.]`,
            });
          }
        }
        return { role: "user" as const, content: parts as never };
      }),
    );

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
    if (!latest) {
      return {
        conversationId: data.conversationId,
        reply: null,
        error: "Couldn't load this response. Please try again.",
      };
    }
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
    const lastHistoryMessage = history[history.length - 1];
    if (!lastHistoryMessage || lastHistoryMessage.role !== "user") {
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
