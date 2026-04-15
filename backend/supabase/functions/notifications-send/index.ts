import { errorResponse, handleOptions, jsonResponse } from "../_shared/http.ts";
import { enforceRateLimit, isAdminRole, requireString } from "../_shared/security.ts";
import { requireUser, serviceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  try {
    const caller = await requireUser(req);
    await enforceRateLimit(req, "notifications-send", caller.id, 50, 60);

    const admin = serviceClient();
    const { data: callerRow, error: callerErr } = await admin
      .from("users")
      .select("id, role")
      .eq("id", caller.id)
      .single();
    if (callerErr) return errorResponse(callerErr.message, 400);
    if (!isAdminRole(callerRow.role)) return errorResponse("Admin role required", 403);

    const payload = await req.json();
    const userId = requireString(payload.user_id, "user_id", 36, 36);
    const title = requireString(payload.title, "title", 1, 160);
    const body = requireString(payload.body, "body", 1, 1000);

    const { data, error } = await admin
      .from("notifications")
      .insert({ user_id: userId, title, body, read: false })
      .select("*")
      .single();
    if (error) return errorResponse(error.message, 400);

    return jsonResponse({ notification: data });
  } catch (error) {
    return errorResponse((error as Error).message, 400);
  }
});

