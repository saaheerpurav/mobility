const twilio = require("twilio");
const { supabase, fetchEventsSince, fetchZoneByIdOrName } = require("./supabase");
const { getActiveUsers } = require("./sessionStore");
const { alertResponse } = require("../utils/responseBuilder");

let lastEventTimestamp = null;
let intervalId = null;
const handledEventIds = new Set();

function createTwilioClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    throw new Error("Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN.");
  }
  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

async function sendAlertToActiveUsers(twilioClient, event) {
  const activeUsers = getActiveUsers();
  if (!activeUsers.length) return;

  let zoneName = "your area";
  if (event.zoneId) {
    const zone = await fetchZoneByIdOrName(event.zoneId);
    if (zone?.name) zoneName = zone.name;
  }

  const body = alertResponse(event, zoneName);
  const from = process.env.TWILIO_WHATSAPP_NUMBER;
  if (!from) return;

  const sendTasks = activeUsers.map(({ contact }) =>
    twilioClient.messages.create({
      from,
      to: contact,
      body
    })
  );

  await Promise.allSettled(sendTasks);
}

async function dispatchSingleEvent(event) {
  if (!event || handledEventIds.has(event.id)) return;
  handledEventIds.add(event.id);
  if (handledEventIds.size > 2000) handledEventIds.clear();

  if (event.riskScore < 75) return;
  const twilioClient = createTwilioClient();
  await sendAlertToActiveUsers(twilioClient, event);
}

async function pollAndDispatchAlerts() {
  try {
    const events = await fetchEventsSince(lastEventTimestamp);
    if (!events.length) return;

    for (const event of events) {
      await dispatchSingleEvent(event);
      lastEventTimestamp = event.createdAt;
    }
  } catch (error) {
    console.error("[alerts] Polling error:", error.message);
  }
}

function startRealtimeSubscription() {
  const channel = supabase.channel("high-risk-events");

  channel
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "events" },
      async (payload) => {
        const event = {
          id: payload.new.id,
          zoneId: payload.new.zone_id,
          riskScore: Number(payload.new.risk_score ?? 0),
          eventType: payload.new.event_type || "unknown",
          message: payload.new.message || "",
          createdAt: payload.new.created_at || new Date().toISOString()
        };

        try {
          await dispatchSingleEvent(event);
          lastEventTimestamp = event.createdAt;
        } catch (error) {
          console.error("[alerts] Realtime dispatch error:", error.message);
        }
      }
    )
    .subscribe((status) => {
      console.log(`[alerts] Realtime subscription status: ${status}`);
    });
}

function startAlertPolling() {
  const enabled = String(process.env.ALERT_POLLING_ENABLED || "true").toLowerCase() === "true";
  startRealtimeSubscription();
  if (!enabled) return;

  const intervalMs = Number(process.env.ALERT_POLL_INTERVAL_MS || 15000);
  if (intervalId) clearInterval(intervalId);

  intervalId = setInterval(pollAndDispatchAlerts, intervalMs);
  intervalId.unref?.();
  console.log(`[alerts] Polling started every ${intervalMs}ms`);
}

module.exports = {
  startAlertPolling
};
