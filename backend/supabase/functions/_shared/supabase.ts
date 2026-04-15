import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { env } from "./env.ts";

export function serviceClient(): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function userClient(authorizationHeader: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authorizationHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireUser(req: Request): Promise<{ id: string; email?: string | null; phone?: string | null }> {
  const authorization = req.headers.get("Authorization");
  if (!authorization || !authorization.toLowerCase().startsWith("bearer ")) {
    throw new Error("Missing or invalid Authorization header");
  }

  const client = userClient(authorization);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    throw new Error("Unauthorized");
  }

  return {
    id: data.user.id,
    email: data.user.email,
    phone: data.user.phone,
  };
}

