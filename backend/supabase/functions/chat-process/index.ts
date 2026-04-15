import { env } from "../_shared/env.ts";
import { errorResponse, handleOptions, jsonResponse } from "../_shared/http.ts";
import { enforceRateLimit, requireString } from "../_shared/security.ts";
import { requireUser, serviceClient } from "../_shared/supabase.ts";

type OpenAIMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

async function generateResponse(messages: OpenAIMessage[]): Promise<string> {
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      messages,
      temperature: 0.4,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI request failed: ${errText}`);
  }

  const body = await response.json();
  const content = body?.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("OpenAI returned an invalid response");
  }
  return content.trim();
}

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  try {
    const user = await requireUser(req);
    await enforceRateLimit(req, "chat-process", user.id, 40, 60);
    const payload = await req.json();
    const message = requireString(payload.message, "message", 1, 2000);
    const platform = requireString(payload.platform ?? "app", "platform", 3, 20);

    if (!["app", "web", "whatsapp"].includes(platform)) {
      return errorResponse("platform must be app, web, or whatsapp", 400);
    }

    const admin = serviceClient();
    const { data: history, error: historyErr } = await admin
      .from("messages")
      .select("message, response")
      .eq("user_id", user.id)
      .eq("platform", platform)
      .order("created_at", { ascending: false })
      .limit(10);
    if (historyErr) return errorResponse(historyErr.message, 400);

    const convo: OpenAIMessage[] = [
      {
        role: "system",
        content:
          "You are an intelligent assistant for a mobile/web/whatsapp platform. Give concise, helpful, actionable responses.",
      },
    ];

    for (const row of [...(history ?? [])].reverse()) {
      convo.push({ role: "user", content: row.message });
      if (row.response) convo.push({ role: "assistant", content: row.response });
    }
    convo.push({ role: "user", content: message });

    const { data: inserted, error: insertErr } = await admin
      .from("messages")
      .insert({
        user_id: user.id,
        platform,
        message,
        context: { source: "chat-process" },
      })
      .select("id")
      .single();
    if (insertErr) return errorResponse(insertErr.message, 400);

    const aiResponse = await generateResponse(convo);

    const { error: updateErr } = await admin
      .from("messages")
      .update({ response: aiResponse })
      .eq("id", inserted.id);
    if (updateErr) return errorResponse(updateErr.message, 400);

    await admin.from("interactions").insert({
      user_id: user.id,
      type: "chatbot",
      source: platform,
      data: { message_id: inserted.id },
    });

    return jsonResponse({
      message_id: inserted.id,
      response: aiResponse,
    });
  } catch (error) {
    return errorResponse((error as Error).message, 400);
  }
});

