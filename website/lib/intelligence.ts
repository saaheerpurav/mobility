import type { EventRecord, ZoneViewModel } from "@/lib/types";
import { getRiskLevel } from "@/lib/zone-utils";

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

type Explanation = {
  summary: string;
  bullets: string[];
};

const eventWeight: Record<EventRecord["type"], number> = {
  accident: 0.28,
  crowd_surge: 0.24,
  lighting_alert: 0.17,
  congestion: 0.18,
  manual: 0.12,
};

export const buildExplanation = (zone: ZoneViewModel, zoneEvents: EventRecord[]): Explanation => {
  const topEvents = zoneEvents.slice(0, 3);
  const risk = zone.riskScore;

  const bullets = [
    risk > 0.68
      ? "Traffic surge and multi-sensor anomalies increase near-term incident probability."
      : "Traffic behavior remains within expected variance for current time window.",
    risk > 0.56
      ? "Street visibility confidence is reduced due to lower lighting in adjacent corridors."
      : "Lighting conditions remain favorable on primary movement corridors.",
    topEvents.length
      ? `Recent events: ${topEvents.map((event) => event.type.replace("_", " ")).join(", ")}.`
      : "No severe incident markers detected in the latest telemetry window.",
  ];

  const summary =
    risk > 0.7
      ? "High risk due to compounding congestion, visibility reduction, and incident clusters."
      : risk > 0.4
        ? "Moderate risk with rising pressure from dynamic traffic and crowd fluctuations."
        : "Low risk with stable mobility flow and no critical anomaly signatures.";

  return { summary, bullets };
};

export const recomputeZoneRisk = (
  zones: ZoneViewModel[],
  events: EventRecord[],
  highSafetyMode: boolean,
): ZoneViewModel[] => {
  const now = Date.now();

  return zones.map((zone) => {
    const zoneEvents = events
      .filter((event) => event.zone_id === zone.id)
      .sort((a, b) => (b.created_at ? new Date(b.created_at).getTime() : 0) - (a.created_at ? new Date(a.created_at).getTime() : 0));

    const incidentImpact = zoneEvents.slice(0, 6).reduce((sum, event) => {
      const weight = eventWeight[event.type] ?? 0.12;
      const eventTime = event.created_at ? new Date(event.created_at).getTime() : now;
      const ageMinutes = Math.max(0, (now - eventTime) / 60000);
      const decay = Math.exp(-ageMinutes / 36);
      return sum + event.severity * weight * decay;
    }, 0);

    const safetyModifier = highSafetyMode ? -0.08 : 0;
    const subtleDrift = (Math.sin(now / 15000 + zone.latitude * 3.7 + zone.longitude * 2.1) + 1) * 0.02 - 0.02;
    const nextRisk = clamp(zone.riskScore * 0.68 + incidentImpact + subtleDrift + safetyModifier);
    const predictedRisk = clamp(nextRisk + Math.max(0.03, incidentImpact * 0.62));
    const confidenceScore = clamp(0.72 + Math.min(0.23, zoneEvents.length * 0.04) - Math.abs(predictedRisk - nextRisk) * 0.3);
    const explanation = buildExplanation({ ...zone, riskScore: nextRisk }, zoneEvents);

    return {
      ...zone,
      riskScore: nextRisk,
      predictedRisk,
      riskLevel: getRiskLevel(nextRisk),
      confidenceScore,
      aiExplanation: explanation.summary,
      recentEvents:
        zoneEvents.length > 0
          ? zoneEvents.slice(0, 4).map((event) => `${event.type.replace("_", " ")} | severity ${(event.severity * 100).toFixed(0)}%`)
          : zone.recentEvents,
      aiBullets: explanation.bullets,
    } as ZoneViewModel & { aiBullets: string[] };
  });
};
