function riskLevelFromScore(score) {
  if (score >= 75) return "High";
  if (score >= 45) return "Medium";
  return "Low";
}

function trendEmoji(trend = "") {
  const normalized = trend.toLowerCase();
  if (normalized.includes("increas")) return "📈 Increasing";
  if (normalized.includes("decreas")) return "📉 Decreasing";
  return "➡ Stable";
}

function zoneRiskResponse(zone) {
  const riskScore = Number(zone.riskScore ?? 0);
  const riskLevel = riskLevelFromScore(riskScore);
  const reasons = Array.isArray(zone.reasons) ? zone.reasons : [zone.reasons].filter(Boolean);
  const reasonText = reasons.length ? reasons.join(" + ") : "Live mobility anomalies";

  return [
    "🚨 Sentient Mobility Grid",
    `Risk Level: ${riskLevel}`,
    `📍 Location: ${zone.name}`,
    `📊 Risk Score: ${riskScore}%`,
    `⚠️ Predicted: ${trendEmoji(zone.trend)}`,
    `💡 Reason: ${reasonText}`
  ].join("\n");
}

function routeResponse(route, mode = "safe") {
  const riskLevel = riskLevelFromScore(route.riskScore);
  const modeLine = mode === "fast" ? "⚡ Mode: Fastest" : "🛡 Mode: Safest";

  return [
    "🧭 Route Recommendation",
    modeLine,
    `🟢 Recommended Route: ${route.name}`,
    `⏱ ETA: ${route.etaMinutes} mins`,
    `🚨 Risk: ${riskLevel} (${route.riskScore}%)`,
    `💡 ${route.reason}`
  ].join("\n");
}

function alertResponse(event, zoneName = "your area") {
  return [
    "🚨 ALERT",
    `Risk increased in ${zoneName}`,
    `Event: ${event.eventType}`,
    "➡ Suggested reroute available"
  ].join("\n");
}

function modeUpdatedResponse(mode) {
  const label = mode === "fast" ? "fastest" : "safe";
  return [
    "✅ Preferences Updated",
    `Mode set to: ${label}`,
    "I will optimize future recommendations accordingly."
  ].join("\n");
}

function shareLocationPrompt() {
  return [
    "📍 Share Your Location",
    "To check safety and traffic near you, please send your live location.",
    "In WhatsApp: tap the 📎 attachment icon → Location → Send Your Current Location"
  ].join("\n");
}

function helpResponse() {
  return [
    "🤖 Sentient Mobility Grid Assistant",
    "Try:",
    "• Is MG Road safe?",
    "• Safe route from A to B",
    "• Traffic near me",
    "• Check risk in zone_21",
    "• Set mode to safe / fastest"
  ].join("\n");
}

function fallbackErrorResponse() {
  return [
    "⚠ Unable to process request right now.",
    "Please retry in a few seconds."
  ].join("\n");
}

function notFoundZoneResponse(query = "that area") {
  return [
    "🔎 I could not find a matching zone.",
    `Please share a clearer area name or zone id for ${query}.`
  ].join("\n");
}

function notFoundRouteResponse(origin, destination) {
  return [
    "🧭 Route lookup unavailable",
    `No route found for ${origin} -> ${destination}.`,
    "Try a nearby landmark or a more common place name."
  ].join("\n");
}

module.exports = {
  zoneRiskResponse,
  routeResponse,
  alertResponse,
  modeUpdatedResponse,
  helpResponse,
  fallbackErrorResponse,
  notFoundZoneResponse,
  notFoundRouteResponse,
  shareLocationPrompt,
  riskLevelFromScore
};
