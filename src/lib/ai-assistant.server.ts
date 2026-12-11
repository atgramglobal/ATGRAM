import { APICallError, type ModelMessage } from "ai";
import { createResponsesCall } from "./ai/responses.server";

const INSTRUCTIONS = `You are ATFUN AI, the friendly creative assistant inside the ATFUN social network.
You help members: answer questions, write catchy captions (offer 2-4 options with a few relevant hashtags), suggest post ideas, and give honest tips on creating and sharing content.
Keep replies concise and well formatted with short lists. When you give a caption the member can use directly, put each caption on its own line starting with "Caption: ".
Never claim to see the member's photos, account stats or private data. Never promise followers, reach or engagement. Refuse harmful, harassing or deceptive requests politely.`;

export async function askAssistant(request: Request, history: ModelMessage[], language = "auto") {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { text: null, error: "ATFUN AI is not configured yet." };
  try {
    const { result } = createResponsesCall(
      request,
      { baseURL: "https://ai.gateway.lovable.dev/v1", apiKey: key, model: "openai/gpt-6-astra" },
      history,
      language === "auto"
        ? INSTRUCTIONS +
            "\n\nReply in the same language as the member’s latest message. If they mix languages, follow the language they primarily use."
        : INSTRUCTIONS +
            "\n\nReply in " +
            language +
            ". Keep the response in " +
            language +
            " unless the member explicitly requests another language.",
    );
    const text = (await result.text).trim();
    if (!text) return { text: null, error: "ATFUN AI couldn't answer that one." };
    return { text: text.slice(0, 20000), error: null };
  } catch (error) {
    let message = "ATFUN AI is unavailable right now. Please try again shortly.";
    if (APICallError.isInstance(error)) {
      try {
        const body = JSON.parse(error.responseBody || "{}");
        message = body.message || body.error?.message || message;
      } catch {
        /* keep default */
      }
      if ([402, 403].includes(error.statusCode ?? 0)) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin
          .from("ai_gateway_state")
          .upsert({ id: true, blocked: true, reason: message, status: error.statusCode ?? null });
      }
    }
    return { text: null, error: message };
  }
}
