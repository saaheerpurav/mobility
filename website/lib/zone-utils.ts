import type { EventRecord, RiskLevel, ZoneRecord, ZoneViewModel } from "@/lib/types";

const DEFAULT_CENTER = { latitude: 37.7749, longitude: -122.4194 };

const toNumber = (value: unknown, fallback = 0) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const getRiskLevel = (riskScore: number): RiskLevel => {
  if (riskScore >= 0.7) return "high";
  if (riskScore >= 0.4) return "medium";
  return "low";
};

export const zoneIdFromRow = (zone: ZoneRecord) => {
  const explicit = zone.zone_id ?? zone.id;
  if (typeof explicit === "string" && explicit.length > 0) return explicit;
  return `zone_${Math.random().toString(36).slice(2, 8)}`;
};

export const deriveExplanation = (zone: ZoneRecord, riskScore: number) => {
  if (typeof zone.ai_explanation === "string" && zone.ai_explanation.length > 0) {
    return zone.ai_explanation;
  }

  if (riskScore >= 0.7) {
    return "Risk is high due to low lighting, traffic spike, and recent incident activity.";
  }
  if (riskScore >= 0.4) {
    return "Risk is moderate due to mixed crowd density and intermittent congestion patterns.";
  }
  return "Risk is stable with balanced traffic flow and no severe incidents in the immediate window.";
};

export const normalizeZone = (zone: ZoneRecord, fallbackIndex: number): ZoneViewModel => {
  const id = zoneIdFromRow(zone);
  const riskScore = clamp(toNumber(zone.risk_score ?? zone.risk, Math.random() * 0.45));
  const predictedRisk = clamp(
    toNumber(zone.predicted_risk, riskScore + (Math.random() * 0.22 - 0.11)),
  );
  const latitude = toNumber(zone.latitude ?? zone.lat, DEFAULT_CENTER.latitude + fallbackIndex * 0.004);
  const longitude = toNumber(
    zone.longitude ?? zone.lng,
    DEFAULT_CENTER.longitude + fallbackIndex * 0.004,
  );

  return {
    id,
    name:
      (typeof zone.name === "string" && zone.name) ||
      (typeof zone.zone_name === "string" && zone.zone_name) ||
      `Zone ${fallbackIndex + 1}`,
    riskScore,
    predictedRisk,
    riskLevel: getRiskLevel(riskScore),
    aiExplanation: deriveExplanation(zone, riskScore),
    recentEvents: Array.isArray(zone.recent_events)
      ? zone.recent_events.map(String)
      : ["Monitoring baseline traffic sensors"],
    confidenceScore: clamp(toNumber(zone.confidence_score, 0.82)),
    latitude,
    longitude,
  };
};

export const averageCenter = (zones: ZoneViewModel[]) => {
  if (zones.length === 0) {
    return DEFAULT_CENTER;
  }

  const sum = zones.reduce(
    (acc, zone) => {
      acc.latitude += zone.latitude;
      acc.longitude += zone.longitude;
      return acc;
    },
    { latitude: 0, longitude: 0 },
  );

  return {
    latitude: sum.latitude / zones.length,
    longitude: sum.longitude / zones.length,
  };
};

export const applyEventImpact = (zones: ZoneViewModel[], event: EventRecord): ZoneViewModel[] => {
  const impact = clamp(event.severity * 0.35, 0.03, 0.25);
  return zones.map((zone) => {
    if (zone.id !== event.zone_id) return zone;
    const nextRisk = clamp(zone.riskScore + impact);
    const nextPredicted = clamp((nextRisk + zone.predictedRisk) / 2 + 0.1);
    const eventHeadline = `${event.type.replace("_", " ")} severity ${event.severity.toFixed(2)}`;
    return {
      ...zone,
      riskScore: nextRisk,
      predictedRisk: nextPredicted,
      riskLevel: getRiskLevel(nextRisk),
      recentEvents: [eventHeadline, ...zone.recentEvents].slice(0, 4),
      aiExplanation:
        nextRisk >= 0.7
          ? "Risk is high due to recent severe incident signal combined with congestion acceleration."
          : zone.aiExplanation,
    };
  });
};
