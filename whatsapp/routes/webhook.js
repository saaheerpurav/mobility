const express = require("express");
const twilio = require("twilio");
const {
  fetchZoneByIdOrName,
  fetchRoutes,
  fetchZonesNearby
} = require("../services/supabase");
const {
  getSession,
  updateSession,
  registerActiveUser
} = require("../services/sessionStore");
const { parseIncomingMessage } = require("../utils/parser");
const {
  zoneRiskResponse,
  routeResponse,
  modeUpdatedResponse,
  helpResponse,
  fallbackErrorResponse,
  notFoundZoneResponse,
  notFoundRouteResponse,
  shareLocationPrompt
} = require("../utils/responseBuilder");
const { computeCompositeRisk, pickBestRoute, nearestZone, generateFakeZone, generateFakeRoute } = require("../utils/riskEngine");
const { generateAIRoute, generateAIZone } = require("../services/aiService");

const router = express.Router();

function twimlMessage(text) {
  const twiml = new twilio.twiml.MessagingResponse();
  twiml.message(text);
  return twiml.toString();
}

function extractIncomingLocation(body) {
  const latitude = body.Latitude ? Number(body.Latitude) : null;
  const longitude = body.Longitude ? Number(body.Longitude) : null;

  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { latitude, longitude };
  }
  return null;
}

async function resolveZoneFromEntities(entities) {
  const candidate = entities.zoneId || entities.location;
  if (!candidate) return null;
  return fetchZoneByIdOrName(candidate);
}

function buildZoneWithCompositeRisk(zone) {
  return {
    ...zone,
    riskScore: computeCompositeRisk(zone)
  };
}

router.post("/", async (req, res) => {
  const userPhone = req.body.From;
  const incomingText = req.body.Body || "";
  const location = extractIncomingLocation(req.body);

  if (!userPhone) {
    return res.status(400).send("Missing sender number");
  }

  registerActiveUser(userPhone, userPhone);
  const currentSession = getSession(userPhone);

  try {
    const mediaCount = Number(req.body.NumMedia || 0);
    if (mediaCount > 0) {
      const mediaType = String(req.body.MediaContentType0 || "");
      if (mediaType.startsWith("audio/")) {
        return res
          .type("text/xml")
          .status(200)
          .send(
            twimlMessage(
              "🎤 Voice note received.\nVoice transcription is optional and currently disabled.\nPlease send text or location pin."
            )
          );
      }
    }

    const parsed = parseIncomingMessage(incomingText, location);
    let responseText = helpResponse();

    if (parsed.intent === "set_mode") {
      updateSession(userPhone, { mode: parsed.entities.mode, lastQuery: parsed.rawText });
      responseText = modeUpdatedResponse(parsed.entities.mode);
    } else if (parsed.intent === "route") {
      const routes = await fetchRoutes(parsed.entities.origin, parsed.entities.destination);
      const mode = currentSession.mode || "safe";
      const best =
        pickBestRoute(routes, mode) ||
        (await generateAIRoute(parsed.entities.origin, parsed.entities.destination, mode)) ||
        generateFakeRoute(parsed.entities.origin, parsed.entities.destination, mode);
      responseText = routeResponse(best, mode);
      updateSession(userPhone, { lastQuery: parsed.rawText });
    } else if (parsed.intent === "zone_risk" || parsed.intent === "traffic") {
      let zone = await resolveZoneFromEntities(parsed.entities);

      if (!zone && currentSession?.lastLocation) {
        const nearby = await fetchZonesNearby(
          currentSession.lastLocation.latitude,
          currentSession.lastLocation.longitude
        );
        zone = nearestZone(
          nearby,
          currentSession.lastLocation.latitude,
          currentSession.lastLocation.longitude
        )?.zone;
      }

      const zoneName = parsed.entities.location || parsed.entities.zoneId;

      if (!zone && zoneName) {
        zone = await generateAIZone(zoneName);
      }

      if (!zone && currentSession?.lastLocation) {
        zone = generateFakeZone(currentSession.lastLocation.latitude, currentSession.lastLocation.longitude);
        zone.name = zoneName || "Your Current Area";
      }

      if (!zone) {
        responseText = notFoundZoneResponse(zoneName);
      } else {
        const enrichedZone = buildZoneWithCompositeRisk(zone);
        const nfcBase = process.env.NFC_ZONE_BASE_URL;
        responseText = [
          zoneRiskResponse(enrichedZone),
          nfcBase && zone.id ? `🔗 NFC Zone: ${nfcBase}/${zone.id}` : ""
        ]
          .filter(Boolean)
          .join("\n");
      }
      updateSession(userPhone, { lastQuery: parsed.rawText });
    } else if (parsed.intent === "request_location") {
      if (currentSession?.lastLocation) {
        const fake = generateFakeZone(currentSession.lastLocation.latitude, currentSession.lastLocation.longitude);
        responseText = zoneRiskResponse(buildZoneWithCompositeRisk(fake));
      } else {
        responseText = shareLocationPrompt();
      }
      updateSession(userPhone, { lastQuery: parsed.rawText });
    } else if (parsed.intent === "live_location") {
      const zones = await fetchZonesNearby(parsed.entities.latitude, parsed.entities.longitude);
      const nearest = nearestZone(zones, parsed.entities.latitude, parsed.entities.longitude);

      const zoneToShow = nearest
        ? buildZoneWithCompositeRisk(nearest.zone)
        : buildZoneWithCompositeRisk(generateFakeZone(parsed.entities.latitude, parsed.entities.longitude));

      responseText = [
        zoneRiskResponse(zoneToShow),
        nearest ? `📡 Distance: ${nearest.distanceKm.toFixed(2)} km` : "",
        process.env.MOBILE_APP_DEEP_LINK ? `📱 Open app: ${process.env.MOBILE_APP_DEEP_LINK}` : ""
      ]
        .filter(Boolean)
        .join("\n");

      updateSession(userPhone, {
        lastQuery: parsed.rawText || "live_location",
        lastLocation: {
          latitude: parsed.entities.latitude,
          longitude: parsed.entities.longitude
        }
      });
    } else {
      responseText = helpResponse();
    }

    res.type("text/xml").status(200).send(twimlMessage(responseText));
  } catch (error) {
    console.error("[webhook] Error:", error.message);
    res.type("text/xml").status(200).send(twimlMessage(fallbackErrorResponse()));
  }
});

module.exports = router;
