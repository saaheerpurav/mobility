import { errorResponse, handleOptions, jsonResponse } from "../_shared/http.ts";
import { enforceRateLimit, requireString } from "../_shared/security.ts";
import { requireUser, serviceClient } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;
  if (req.method !== "POST") return errorResponse("Method not allowed", 405);

  try {
    const user = await requireUser(req);
    await enforceRateLimit(req, "nfc-scan", user.id, 120, 60);
    const payload = await req.json();
    const tagUid = requireString(payload.tag_uid, "tag_uid", 4, 128);
    const source = requireString(payload.source ?? "nfc", "source", 3, 20);

    const admin = serviceClient();
    const { data: me, error: meErr } = await admin
      .from("users")
      .select("id, role")
      .eq("id", user.id)
      .single();
    if (meErr) return errorResponse(meErr.message, 400);

    const { data: tag, error: tagErr } = await admin
      .from("nfc_tags")
      .select("id, tag_uid, linked_user_id, metadata")
      .eq("tag_uid", tagUid)
      .maybeSingle();
    if (tagErr) return errorResponse(tagErr.message, 400);
    if (!tag) {
      await admin.from("interactions").insert({
        user_id: user.id,
        type: "nfc_scan",
        source,
        data: { tag_uid: tagUid, result: "invalid_tag" },
      });
      return errorResponse("Invalid NFC tag", 404);
    }

    const canAccess =
      me.role === "admin" ||
      tag.linked_user_id === null ||
      tag.linked_user_id === user.id;
    if (!canAccess) {
      return errorResponse("You are not authorized for this NFC tag", 403);
    }

    await admin.from("interactions").insert({
      user_id: user.id,
      type: "nfc_scan",
      source,
      data: {
        tag_uid: tag.tag_uid,
        tag_id: tag.id,
      },
    });

    return jsonResponse({
      tag: {
        id: tag.id,
        uid: tag.tag_uid,
        linked_user_id: tag.linked_user_id,
        metadata: tag.metadata,
      },
      action: tag.metadata?.action ?? "none",
    });
  } catch (error) {
    return errorResponse((error as Error).message, 400);
  }
});

