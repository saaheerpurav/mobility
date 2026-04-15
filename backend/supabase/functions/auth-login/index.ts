import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { env } from "../_shared/env.ts";
import { errorResponse, handleOptions, jsonResponse } from "../_shared/http.ts";
import { enforceRateLimit, requireEmail, requirePhone, requireString } from "../_shared/security.ts";

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;

  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  try {
    await enforceRateLimit(req, "auth-login", undefined, 30, 60);
    const payload = await req.json();
    const method = requireString(payload.method ?? "password", "method", 3, 20);

    const anonClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    if (method === "password") {
      const email = requireEmail(payload.email);
      const password = requireString(payload.password, "password", 8, 128);

      const { data, error } = await anonClient.auth.signInWithPassword({ email, password });
      if (error) return errorResponse(error.message, 401);

      return jsonResponse({
        user: data.user,
        session: data.session,
        access_token: data.session?.access_token ?? null,
        refresh_token: data.session?.refresh_token ?? null,
      });
    }

    if (method === "otp") {
      const phone = requirePhone(payload.phone);
      const { error } = await anonClient.auth.signInWithOtp({
        phone,
        options: {
          shouldCreateUser: true,
        },
      });
      if (error) return errorResponse(error.message, 400);
      return jsonResponse({
        message: "OTP sent successfully",
        phone,
      });
    }

    return errorResponse("Unsupported login method. Use 'password' or 'otp'.", 400);
  } catch (error) {
    return errorResponse((error as Error).message, 400);
  }
});

