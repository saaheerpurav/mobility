import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { env } from "../_shared/env.ts";
import { errorResponse, handleOptions, jsonResponse } from "../_shared/http.ts";
import { enforceRateLimit, requireEmail, requirePhone, requireString } from "../_shared/security.ts";
import { serviceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;

  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  try {
    await enforceRateLimit(req, "auth-signup", undefined, 20, 60);
    const payload = await req.json();
    const email = requireEmail(payload.email);
    const password = requireString(payload.password, "password", 8, 128);
    const name = requireString(payload.name, "name", 2, 120);
    const phone = payload.phone ? requirePhone(payload.phone) : null;

    const anonClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authError } = await anonClient.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    });
    if (authError) return errorResponse(authError.message, 400);
    if (!authData.user) return errorResponse("Signup failed", 400);

    const admin = serviceClient();
    const { error: userErr } = await admin.from("users").upsert({
      id: authData.user.id,
      name,
      email,
      phone,
      role: "user",
    });
    if (userErr) return errorResponse(userErr.message, 400);

    const { error: profileErr } = await admin.from("profiles").upsert({
      user_id: authData.user.id,
      preferences: {},
    });
    if (profileErr) return errorResponse(profileErr.message, 400);

    return jsonResponse({
      user: authData.user,
      session: authData.session,
      message: "Signup successful",
    });
  } catch (error) {
    return errorResponse((error as Error).message, 400);
  }
});

