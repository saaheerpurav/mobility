import { errorResponse, handleOptions, jsonResponse } from "../_shared/http.ts";
import { enforceRateLimit, requireString } from "../_shared/security.ts";
import { requireUser, serviceClient, userClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;

  const authorization = req.headers.get("Authorization");
  if (!authorization) return errorResponse("Missing Authorization header", 401);

  try {
    const user = await requireUser(req);
    await enforceRateLimit(req, "user-profile", user.id, 120, 60);
    const client = userClient(authorization);

    if (req.method === "GET") {
      const { data: userRow, error: userErr } = await client
        .from("users")
        .select("id, name, email, phone, role, created_at")
        .eq("id", user.id)
        .single();
      if (userErr) return errorResponse(userErr.message, 400);

      const { data: profileRow, error: profileErr } = await client
        .from("profiles")
        .select("id, user_id, avatar_url, bio, preferences, created_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (profileErr) return errorResponse(profileErr.message, 400);

      return jsonResponse({ user: userRow, profile: profileRow });
    }

    if (req.method === "PUT") {
      const payload = await req.json();
      const updates: Record<string, unknown> = {};
      if (payload.name !== undefined) updates.name = requireString(payload.name, "name", 2, 120);
      if (payload.phone !== undefined) updates.phone = requireString(payload.phone, "phone", 8, 30);

      if (Object.keys(updates).length > 0) {
        const { error: userUpdateErr } = await client.from("users").update(updates).eq("id", user.id);
        if (userUpdateErr) return errorResponse(userUpdateErr.message, 400);
      }

      const profileUpdates: Record<string, unknown> = { user_id: user.id };
      if (payload.avatar_url !== undefined) profileUpdates.avatar_url = payload.avatar_url;
      if (payload.bio !== undefined) profileUpdates.bio = payload.bio;
      if (payload.preferences !== undefined) profileUpdates.preferences = payload.preferences;

      const admin = serviceClient();
      const { data, error } = await admin
        .from("profiles")
        .upsert(profileUpdates, { onConflict: "user_id" })
        .select("id, user_id, avatar_url, bio, preferences, created_at")
        .single();
      if (error) return errorResponse(error.message, 400);

      return jsonResponse({ profile: data, message: "Profile updated" });
    }

    return errorResponse("Method not allowed", 405);
  } catch (error) {
    return errorResponse((error as Error).message, 401);
  }
});

