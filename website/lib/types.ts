export type RiskLevel = "high" | "medium" | "low";

export type ZoneRecord = {
  id?: string;
  zone_id?: string;
  name?: string;
  zone_name?: string;
  risk_score?: number;
  risk?: number;
  predicted_risk?: number;
  ai_explanation?: string;
  recent_events?: string[];
  latitude?: number;
  longitude?: number;
  lat?: number;
  lng?: number;
  confidence_score?: number;
  [key: string]: unknown;
};

export type EventRecord = {
  id?: string;
  zone_id: string;
  type: "accident" | "crowd_surge" | "lighting_alert" | "congestion" | "manual";
  severity: number;
  created_at?: string;
  [key: string]: unknown;
};

export type ZoneViewModel = {
  id: string;
  name: string;
  riskScore: number;
  predictedRisk: number;
  riskLevel: RiskLevel;
  aiExplanation: string;
  recentEvents: string[];
  confidenceScore: number;
  latitude: number;
  longitude: number;
  aiBullets?: string[];
};
