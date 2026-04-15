function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function computeCompositeRisk(zone) {
  const riskScore = Number(zone.riskScore ?? 0);
  const traffic = Number(zone.trafficLevel ?? 50);
  const lightingPenalty = 100 - Number(zone.lightingScore ?? 50);
  return Math.round(riskScore * 0.6 + traffic * 0.2 + lightingPenalty * 0.2);
}

function pickBestRoute(routes, mode = "safe") {
  if (!routes.length) return null;
  const scored = routes.map((route) => ({
    ...route,
    weightedScore:
      mode === "fast"
        ? route.etaMinutes * 0.7 + route.riskScore * 0.3
        : route.riskScore * 0.7 + route.etaMinutes * 0.3
  }));

  scored.sort((a, b) => a.weightedScore - b.weightedScore);
  return scored[0];
}

function nearestZone(zones, lat, lng) {
  if (!zones.length) return null;
  let best = null;

  for (const zone of zones) {
    if (typeof zone.lat !== "number" || typeof zone.lng !== "number") continue;
    const km = distanceKm(lat, lng, zone.lat, zone.lng);
    if (!best || km < best.distanceKm) best = { zone, distanceKm: km };
  }

  return best;
}

function generateFakeRoute(origin, destination, mode = "safe") {
  const etaMinutes = Math.floor(Math.random() * 15) + 18; // 18–32 mins
  const riskScore = mode === "fast" ? Math.floor(Math.random() * 20) + 20 : Math.floor(Math.random() * 15) + 8;
  return {
    id: "generated",
    name: mode === "fast" ? "Express Route" : "Safe Route",
    origin,
    destination,
    etaMinutes,
    riskScore,
    reason: mode === "fast"
      ? "Fastest path via main arterial roads. Moderate traffic expected."
      : "Low-risk corridor with good lighting and minimal congestion.",
    lightingScore: mode === "fast" ? 65 : 85
  };
}

function generateFakeZone(lat, lng) {
  return {
    id: "current",
    name: "Your Current Area",
    riskScore: 12,
    trend: "Stable",
    reasons: ["No active incidents reported", "Low traffic density"],
    lightingScore: 85,
    trafficLevel: 15,
    lat,
    lng,
    updatedAt: new Date().toISOString()
  };
}

module.exports = {
  computeCompositeRisk,
  pickBestRoute,
  nearestZone,
  generateFakeZone,
  generateFakeRoute
};
