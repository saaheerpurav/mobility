import { env } from "../_shared/env.ts";
import { errorResponse } from "../_shared/http.ts";
import { requirePhone, requireString } from "../_shared/security.ts";
import { serviceClient } from "../_shared/supabase.ts";

function xmlResponse(xml: string, status = 200): Response {
  return new Response(xml, {
    status,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

async function hmacSha1Base64(key: string, payload: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

async function verifyTwilioSignature(req: Request, form: URLSearchParams): Promise<boolean> {
  if (!env.TWILIO_AUTH_TOKEN || !env.TWILIO_WEBHOOK_URL) return false;
  const signature = req.headers.get("x-twilio-signature");
  if (!signature) return false;

  const sortedEntries = [...form.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const payload = env.TWILIO_WEBHOOK_URL + sortedEntries.map(([k, v]) => `${k}${v}`).join("");
  const computed = await hmacSha1Base64(env.TWILIO_AUTH_TOKEN, payload);
  return computed === signature;
}

async function generateResponse(conversation: string[]): Promise<string> {
  if (!env.OPENAI_API_KEY) return "Service is temporarily unavailable.";
  const prompt = conversation.join("\n");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      messages: [
        { role: "system", content: "You are a helpful WhatsApp assistant. Keep responses concise." },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
    }),
  });

  if (!response.ok) return "I am having trouble responding right now.";
  const body = await response.json();
  return body?.choices?.[0]?.message?.content?.trim() ?? "I could not process that.";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  try {
    const raw = await req.text();
    const form = new URLSearchParams(raw);

    const signatureOk = await verifyTwilioSignature(req, form);
    if (!signatureOk) {
      return xmlResponse('<Response><Message>Unauthorized webhook request.</Message></Response>', 403);
    }

    const from = requirePhone(form.get("From")?.replace("whatsapp:", ""));
    const inbound = requireString(form.get("Body"), "Body", 1, 2000);
    const messageSid = requireString(form.get("MessageSid"), "MessageSid", 10, 120);
    const admin = serviceClient();

    const { data: user } = await admin
      .from("users")
      .select("id")
      .eq("phone", from)
      .maybeSingle();

    const userId = user?.id ?? null;
    const { data: history } = await admin
      .from("messages")
      .select("message, response")
      .eq("platform", "whatsapp")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(6);

    const conversation: string[] = [];
    for (const row of [...(history ?? [])].reverse()) {
      conversation.push(`User: ${row.message}`);
      if (row.response) conversation.push(`Assistant: ${row.response}`);
    }
    conversation.push(`User: ${inbound}`);

    const { data: msgRow, error: msgErr } = await admin
      .from("messages")
      .insert({
        user_id: userId,
        platform: "whatsapp",
        message: inbound,
        context: { phone: from, message_sid: messageSid },
      })
      .select("id")
      .single();
    if (msgErr) return errorResponse(msgErr.message, 400);

    const reply = await generateResponse(conversation);

    await admin.from("messages").update({ response: reply }).eq("id", msgRow.id);
    await admin.from("interactions").insert({
      user_id: userId,
      type: "chatbot",
      source: "whatsapp",
      data: { message_id: msgRow.id, phone: from },
    });

    const escaped = reply
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");

    return xmlResponse(`<Response><Message>${escaped}</Message></Response>`);
  } catch (error) {
    return xmlResponse(`<Response><Message>${(error as Error).message}</Message></Response>`, 400);
  }
});

