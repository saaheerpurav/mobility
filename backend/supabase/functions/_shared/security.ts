import { serviceClient } from "./supabase.ts";

function getClientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function enforceRateLimit(
  req: Request,
  endpointKey: string,
  userId?: string,
  maxRequests = 60,
  windowSeconds = 60,
): Promise<void> {
  const key = `${endpointKey}:${userId ?? getClientIp(req)}`;
  const client = serviceClient();

  const { data, error } = await client.rpc("check_rate_limit", {
    p_key: key,
    p_max_requests: maxRequests,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    throw new Error(`Rate limit check failed: ${error.message}`);
  }

  if (!data) {
    throw new Error("Rate limit exceeded");
  }
}

export function requireString(
  value: unknown,
  field: string,
  min = 1,
  max = 5000,
): string {
  if (typeof value !== "string") throw new Error(`${field} must be a string`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new Error(`${field} must be between ${min} and ${max} characters`);
  }
  return trimmed;
}

export function requireEmail(email: unknown): string {
  const parsed = requireString(email, "email", 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed)) {
    throw new Error("Invalid email format");
  }
  return parsed;
}

export function requirePhone(phone: unknown): string {
  const parsed = requireString(phone, "phone", 8, 20);
  if (!/^\+?[1-9]\d{7,14}$/.test(parsed.replace(/\s+/g, ""))) {
    throw new Error("Invalid phone format");
  }
  return parsed.replace(/\s+/g, "");
}

export function isAdminRole(role: unknown): boolean {
  return role === "admin";
}

