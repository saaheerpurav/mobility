const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { persistSession: false }
});

function mapZoneRecord(zone) {
  if (!zone) return null;
  return {
    id: zone.id || zone.zone_id,
    name: zone.name || zone.zone_name || "Unknown Zone",
    riskScore: Number(zone.risk_score ?? zone.risk ?? 0),
    trend: zone.trend || zone.predicted_trend || "Stable",
    reasons: zone.reasons || zone.risk_reasons || [],
    lightingScore: Number(zone.lighting_score ?? 50),
    trafficLevel: Number(zone.traffic_level ?? 50),
    lat: zone.lat || zone.latitude,
    lng: zone.lng || zone.longitude,
    updatedAt: zone.updated_at || zone.created_at || new Date().toISOString()
  };
}

async function fetchZoneByIdOrName(zoneIdOrName) {
  if (!zoneIdOrName) return null;

  const normalized = String(zoneIdOrName).trim();
  const zoneIdCandidate = normalized.toLowerCase();

  let response = await supabase
    .from("zones")
    .select("*")
    .or(`id.eq.${zoneIdCandidate},zone_id.eq.${zoneIdCandidate},name.ilike.%${normalized}%`)
    .limit(1)
    .maybeSingle();

  if (response.error) {
    throw new Error(`Failed to fetch zone: ${response.error.message}`);
  }

  return mapZoneRecord(response.data);
}

async function fetchZonesNearby(lat, lng, radiusDegrees = 0.02) {
  const latMin = lat - radiusDegrees;
  const latMax = lat + radiusDegrees;
  const lngMin = lng - radiusDegrees;
  const lngMax = lng + radiusDegrees;

  const { data, error } = await supabase
    .from("zones")
    .select("*")
    .gte("latitude", latMin)
    .lte("latitude", latMax)
    .gte("longitude", lngMin)
    .lte("longitude", lngMax)
    .limit(50);

  if (error) {
    throw new Error(`Failed to fetch nearby zones: ${error.message}`);
  }

  return (data || []).map(mapZoneRecord);
}

async function fetchRoutes(origin, destination) {
  const { data, error } = await supabase
    .from("routes")
    .select("*")
    .ilike("origin", `%${origin}%`)
    .ilike("destination", `%${destination}%`)
    .order("risk_score", { ascending: true })
    .order("eta_minutes", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch routes: ${error.message}`);
  }

  return (data || []).map((route) => ({
    id: route.id,
    name: route.name || route.route_name || "Unnamed Route",
    origin: route.origin,
    destination: route.destination,
    etaMinutes: Number(route.eta_minutes ?? 0),
    riskScore: Number(route.risk_score ?? 0),
    reason: route.reason || route.route_reason || "Balanced route profile",
    lightingScore: Number(route.lighting_score ?? 50)
  }));
}

async function fetchEventsSince(isoTimestamp) {
  let query = supabase.from("events").select("*").order("created_at", { ascending: true });

  if (isoTimestamp) {
    query = query.gt("created_at", isoTimestamp);
  }

  const { data, error } = await query.limit(100);
  if (error) {
    throw new Error(`Failed to fetch events: ${error.message}`);
  }

  return (data || []).map((event) => ({
    id: event.id,
    zoneId: event.zone_id,
    riskScore: Number(event.risk_score ?? 0),
    eventType: event.event_type || "unknown",
    message: event.message || "",
    createdAt: event.created_at || new Date().toISOString()
  }));
}

module.exports = {
  supabase,
  fetchZoneByIdOrName,
  fetchZonesNearby,
  fetchRoutes,
  fetchEventsSince
};
