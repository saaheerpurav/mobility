export type PersonalizationMode = 'safety_first' | 'fastest' | 'balanced';

export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type ZoneMetrics = {
  crime: number;
  traffic: number;
  lighting: number;
};

export type ZoneRisk = {
  current: number;
  predicted15: number;
  predicted30: number;
  explanation: string;
};

export type Zone = {
  id: string;
  name: string;
  center: Coordinate;
  radius: number;
  metrics: ZoneMetrics;
};

export type RouteOption = {
  id: string;
  label: string;
  etaMins: number;
  distanceKm: number;
  coordinates: Coordinate[];
  zoneIds: string[];
  riskScore: number;
  predictedRiskScore: number;
  explanation: string;
};

export type RouteSkeleton = {
  id: string;
  label: string;
  etaMins: number;
  distanceKm: number;
  coordinates: Coordinate[];
  zoneIds: string[];
};

export type AlertPayload = {
  timestamp: number;
  risk: number;
  location: Coordinate | null;
};
