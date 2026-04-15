"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import Map, { Marker, NavigationControl } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import type { EventRecord, ZoneRecord, ZoneViewModel } from "@/lib/types";
import { getSupabaseClient } from "@/lib/supabase";
import { applyEventImpact, averageCenter, getRiskLevel, normalizeZone } from "@/lib/zone-utils";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  AlertTriangle,
  BellRing,
  BrainCircuit,
  MoonStar,
  Route,
  ShieldCheck,
  Siren,
  Sparkles,
  UsersRound,
} from "lucide-react";

type RouteOption = {
  id: string;
  name: string;
  etaMinutes: number;
  riskScore: number;
  recommendation: string;
  safest: boolean;
};

const normalizeEvent = (event: Partial<EventRecord>): EventRecord => ({
  id: event.id,
  zone_id: typeof event.zone_id === "string" && event.zone_id.length > 0 ? event.zone_id : "zone_unknown",
  type: (typeof event.type === "string" ? event.type : "manual") as EventRecord["type"],
  severity:
    typeof event.severity === "number" && Number.isFinite(event.severity)
      ? event.severity
      : Number(event.severity ?? 0.4),
  created_at: event.created_at,
});

const eventLabel = (event: EventRecord) => {
  const zone = (event.zone_id ?? "zone_unknown").replace("zone_", "Zone ");
  const type = (event.type ?? "manual").replace("_", " ");
  return `${type[0]?.toUpperCase() ?? ""}${type.slice(1)} in ${zone}`;
};

const eventTimestamp = (event: EventRecord) => {
  const ts = event.created_at ? new Date(event.created_at) : new Date();
  if (Number.isNaN(ts.getTime())) return "--:--";
  return ts.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const createDemoZones = (): ZoneViewModel[] => {
  const base: Array<Pick<ZoneViewModel, "id" | "name" | "latitude" | "longitude" | "riskScore">> = [
    { id: "zone_21", name: "Civic Core", latitude: 37.7781, longitude: -122.417, riskScore: 0.71 },
    { id: "zone_12", name: "Transit Hub", latitude: 37.772, longitude: -122.427, riskScore: 0.42 },
    { id: "zone_07", name: "Waterfront", latitude: 37.768, longitude: -122.408, riskScore: 0.26 },
    { id: "zone_31", name: "University Ring", latitude: 37.784, longitude: -122.404, riskScore: 0.64 },
  ];

  return base.map((zone) => ({
    ...zone,
    predictedRisk: Math.min(1, zone.riskScore + 0.12),
    riskLevel: getRiskLevel(zone.riskScore),
    aiExplanation:
      zone.riskScore >= 0.7
        ? "Risk is high due to low lighting, traffic spike, and recent incident clusters."
        : "Risk is stable with active camera visibility and lower incident pressure.",
    recentEvents: ["Monitoring baseline traffic sensors"],
    confidenceScore: 0.81,
  }));
};

const riskColor = (riskLevel: ZoneViewModel["riskLevel"]) => {
  if (riskLevel === "high") return "#FF3B3B";
  if (riskLevel === "medium") return "#FFC857";
  return "#00FFB2";
};

const mapStyleForMode = (nightMode: boolean): StyleSpecification => ({
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: nightMode
          ? [
              "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
              "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
              "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
            ]
          : [
              "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
              "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
              "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
            ],
        tileSize: 256,
        attribution: "&copy; OpenStreetMap contributors",
      },
    },
    layers: [
      {
        id: "osm-base",
        type: "raster",
        source: "osm",
      },
    ],
  });

const particleSeed = [
  { id: "p-0", left: "11.5%", top: "52.1%", size: "3.4px", delay: "1.8s", duration: "4.1s" },
  { id: "p-1", left: "46.9%", top: "93.7%", size: "2.3px", delay: "0.9s", duration: "4.2s" },
  { id: "p-2", left: "49.7%", top: "67.5%", size: "2.6px", delay: "3.2s", duration: "7.7s" },
  { id: "p-3", left: "40.3%", top: "91.6%", size: "3.3px", delay: "3.3s", duration: "7.6s" },
  { id: "p-4", left: "98.1%", top: "36.0%", size: "3.2px", delay: "1.8s", duration: "4.3s" },
  { id: "p-5", left: "71.1%", top: "61.1%", size: "2.3px", delay: "0.8s", duration: "4.6s" },
  { id: "p-6", left: "14.3%", top: "85.5%", size: "3.3px", delay: "0.9s", duration: "7.1s" },
  { id: "p-7", left: "36.6%", top: "57.2%", size: "2.2px", delay: "2.2s", duration: "7.4s" },
  { id: "p-8", left: "15.6%", top: "40.3%", size: "2.4px", delay: "0.7s", duration: "6.4s" },
  { id: "p-9", left: "93.9%", top: "83.5%", size: "3.9px", delay: "3.3s", duration: "7.8s" },
  { id: "p-10", left: "32.2%", top: "18.1%", size: "3.9px", delay: "1.0s", duration: "4.7s" },
  { id: "p-11", left: "19.2%", top: "66.8%", size: "3.0px", delay: "0.7s", duration: "6.1s" },
  { id: "p-12", left: "39.7%", top: "4.9%", size: "3.6px", delay: "2.3s", duration: "7.2s" },
  { id: "p-13", left: "51.3%", top: "2.0%", size: "2.4px", delay: "0.4s", duration: "6.0s" },
];

const buildRouteOptions = (
  source: string,
  destination: string,
  zones: ZoneViewModel[],
  highSafetyMode: boolean,
  horizon: number,
): RouteOption[] => {
  const avgRisk = zones.length
    ? zones.reduce((sum, zone) => sum + zone.riskScore, 0) / zones.length
    : 0.35;
  const horizonImpact = horizon * 0.002;
  const safetyOffset = highSafetyMode ? -0.08 : 0;

  const routes: RouteOption[] = [
    {
      id: "r1",
      name: `${source} -> ${destination} (Primary)`,
      etaMinutes: 18,
      riskScore: Math.min(1, Math.max(0, avgRisk + 0.09 + horizonImpact + safetyOffset)),
      recommendation: "Fastest route via arterial lanes.",
      safest: false,
    },
    {
      id: "r2",
      name: `${source} -> ${destination} (Shielded)`,
      etaMinutes: 22,
      riskScore: Math.min(1, Math.max(0, avgRisk - 0.12 + horizonImpact * 0.6 + safetyOffset)),
      recommendation: "Balanced route with better lighting coverage.",
      safest: false,
    },
    {
      id: "r3",
      name: `${source} -> ${destination} (Adaptive)`,
      etaMinutes: 25,
      riskScore: Math.min(1, Math.max(0, avgRisk - 0.05 + horizonImpact * 0.75 + safetyOffset)),
      recommendation: "Adaptive path with dynamic rerouting resilience.",
      safest: false,
    },
  ];

  const safestRisk = Math.min(...routes.map((route) => route.riskScore));
  return routes.map((route) => ({ ...route, safest: route.riskScore === safestRisk }));
};

function AnimatedNumber({
  value,
  suffix = "%",
  decimals = 0,
  className,
  style,
}: {
  value: number;
  suffix?: string;
  decimals?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = performance.now();
    const startValue = display;
    const duration = 480;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startValue + (value - startValue) * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className={className} style={style}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function RiskRing({ riskScore }: { riskScore: number }) {
  const size = 124;
  const stroke = 10;
  const radius = size / 2 - stroke;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * Math.max(0, Math.min(1, riskScore));
  const level = getRiskLevel(riskScore);
  const strokeColor = riskColor(level);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id="risk-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2BC9FF" />
          <stop offset="100%" stopColor={strokeColor} />
        </linearGradient>
      </defs>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={stroke}
        fill="transparent"
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="url(#risk-ring-gradient)"
        strokeWidth={stroke}
        fill="transparent"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        initial={{ strokeDasharray: `0 ${circumference}` }}
        animate={{ strokeDasharray: `${dash} ${circumference}` }}
        transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
      />
      <text
        x="50%"
        y="51%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill="white"
        fontSize="24"
        fontWeight="700"
      >
        {Math.round(riskScore * 100)}
      </text>
      <text
        x="50%"
        y="67%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill="#9ca3af"
        fontSize="10"
      >
        RISK
      </text>
    </svg>
  );
}

export function CommandCenter() {
  const [zones, setZones] = useState<ZoneViewModel[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [routesLoading, setRoutesLoading] = useState(true);
  const [nightMode, setNightMode] = useState(true);
  const [highSafetyMode, setHighSafetyMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Syncing live mobility intelligence...");
  const [source, setSource] = useState("Central Station");
  const [destination, setDestination] = useState("Innovation District");
  const [timeHorizon, setTimeHorizon] = useState(30);
  const [mapFlashColor, setMapFlashColor] = useState<string | null>(null);
  const [routeOptions, setRouteOptions] = useState<RouteOption[]>([]);
  const zonesRef = useRef<ZoneViewModel[]>([]);
  const eventsRef = useRef<EventRecord[]>([]);

  const selectedZone = useMemo(
    () => zones.find((zone) => zone.id === selectedZoneId) ?? zones[0] ?? null,
    [selectedZoneId, zones],
  );

  useEffect(() => {
    zonesRef.current = zones;
    eventsRef.current = events;
  }, [events, zones]);

  useEffect(() => {
    const supabase = getSupabaseClient();

    const loadInitialData = async () => {
      if (!supabase) {
        const demo = createDemoZones();
        setZones(demo);
        setSelectedZoneId((prev) => prev ?? demo[0]?.id ?? null);
        setLoading(false);
        setStatusMessage("Supabase keys missing. Running in immersive demo mode.");
        return;
      }

      const [zonesRes, eventsRes] = await Promise.all([
        supabase.from("zones").select("*"),
        supabase.from("events").select("*").order("created_at", { ascending: false }).limit(30),
      ]);

      const zoneRows = zonesRes.data ?? [];
      const normalized = zoneRows.length ? zoneRows.map(normalizeZone) : createDemoZones();
      setZones(normalized);
      setSelectedZoneId((prev) => prev ?? normalized[0]?.id ?? null);
      setEvents(((eventsRes.data ?? []) as Partial<EventRecord>[]).map(normalizeEvent));
      setLoading(false);

      if (zonesRes.error || eventsRes.error) {
        setStatusMessage("Connected with demo overlay. Check Supabase permissions for live sync.");
      } else {
        setStatusMessage("Live Supabase sync active.");
      }
    };

    loadInitialData();

    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel("sentient-command-center")
      .on("postgres_changes", { event: "*", schema: "public", table: "zones" }, (payload) => {
        const updatedZone = normalizeZone(payload.new as ZoneRecord, 0);
        setZones((current) => {
          const existing = current.findIndex((zone) => zone.id === updatedZone.id);
          if (existing >= 0) {
            const next = [...current];
            next[existing] = { ...next[existing], ...updatedZone };
            return next;
          }
          return [updatedZone, ...current];
        });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, (payload) => {
        const incoming = normalizeEvent(payload.new as Partial<EventRecord>);
        if (!incoming?.zone_id) return;
        setEvents((current) => [incoming, ...current].slice(0, 40));
        setZones((current) => applyEventImpact(current, incoming));
        setMapFlashColor(incoming.severity > 0.62 ? "rgba(255,59,59,0.4)" : "rgba(255,200,87,0.35)");
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const syncRisk = async () => {
      const zonesSnapshot = zonesRef.current;
      const eventsSnapshot = eventsRef.current;
      if (zonesSnapshot.length === 0) return;
      try {
        const response = await fetch("/api/intelligence/risk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            zones: zonesSnapshot,
            events: eventsSnapshot.slice(0, 60),
            highSafetyMode,
          }),
        });
        if (!response.ok) return;
        const payload = (await response.json()) as { zones?: ZoneViewModel[] };
        if (!cancelled && Array.isArray(payload.zones) && payload.zones.length > 0) {
          setZones(payload.zones);
        }
      } catch {
        // Keep UI responsive with last known values if risk sync fails.
      }
    };

    syncRisk();
    const timer = window.setInterval(syncRisk, 7000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [highSafetyMode]);

  useEffect(() => {
    if (!source.trim() || !destination.trim() || zones.length === 0) return;
    let cancelled = false;

    const updateRoutes = async () => {
      setRoutesLoading(true);
      try {
        const response = await fetch("/api/intelligence/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source,
            destination,
            timeHorizon,
            highSafetyMode,
            zones,
          }),
        });

        if (!response.ok) {
          throw new Error("route_api_unavailable");
        }

        const payload = (await response.json()) as { routes?: RouteOption[] };
        if (!cancelled && Array.isArray(payload.routes) && payload.routes.length > 0) {
          setRouteOptions(payload.routes);
          return;
        }
      } catch {
        if (!cancelled) {
          setRouteOptions(buildRouteOptions(source, destination, zones, highSafetyMode, timeHorizon));
        }
      } finally {
        if (!cancelled) setRoutesLoading(false);
      }
    };

    const debounce = window.setTimeout(updateRoutes, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(debounce);
    };
  }, [destination, highSafetyMode, source, timeHorizon, zones]);

  useEffect(() => {
    if (!selectedZone) return;
    let cancelled = false;

    const hydrateExplanation = async () => {
      try {
        const response = await fetch("/api/intelligence/explanation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            zone: selectedZone,
            events: events.slice(0, 40),
          }),
        });

        if (!response.ok) return;
        const payload = (await response.json()) as { summary?: string; bullets?: string[] };
        if (cancelled) return;
        if (!payload.summary && !Array.isArray(payload.bullets)) return;

        setZones((current) =>
          current.map((zone) =>
            zone.id === selectedZone.id
              ? {
                  ...zone,
                  aiExplanation: payload.summary ?? zone.aiExplanation,
                  aiBullets:
                    Array.isArray(payload.bullets) && payload.bullets.length > 0
                      ? payload.bullets
                      : zone.aiBullets,
                }
              : zone,
          ),
        );
      } catch {
        // Fall through to existing explanation text.
      }
    };

    hydrateExplanation();
    return () => {
      cancelled = true;
    };
  }, [events, selectedZone]);

  const center = useMemo(() => averageCenter(zones), [zones]);
  const averageRisk = useMemo(
    () => (zones.length ? zones.reduce((acc, z) => acc + z.riskScore, 0) / zones.length : 0),
    [zones],
  );
  const aiConfidence = useMemo(
    () =>
      zones.length
        ? zones.reduce((acc, zone) => acc + zone.confidenceScore, 0) / zones.length
        : 0.82,
    [zones],
  );
  const activeAlertsCount = useMemo(
    () => events.filter((event) => event.severity >= 0.55).length,
    [events],
  );
  const systemStatus = averageRisk > 0.7 ? "Critical" : averageRisk > 0.45 ? "Elevated" : "Stable";

  const submitSimulation = async (type: EventRecord["type"], severity: number) => {
    const supabase = getSupabaseClient();
    const zoneId = selectedZone?.id ?? zones[0]?.id ?? "zone_21";
    const optimisticEvent: EventRecord = {
      id: `temp-${Date.now()}`,
      zone_id: zoneId,
      type,
      severity,
      created_at: new Date().toISOString(),
    };

    setEvents((current) => [optimisticEvent, ...current].slice(0, 40));
    setZones((current) => applyEventImpact(current, optimisticEvent));
    setStatusMessage(`Simulation sent: ${type.replace("_", " ")} for ${zoneId}.`);
    setMapFlashColor(severity > 0.62 ? "rgba(255,59,59,0.42)" : "rgba(255,200,87,0.35)");

    if (!supabase) {
      setStatusMessage("Supabase keys missing, simulation ran locally only.");
      return;
    }

    const { error } = await supabase.from("events").insert({
      zone_id: zoneId,
      type,
      severity,
    });

    if (error) {
      setStatusMessage(`Simulation failed to persist (${error.message}).`);
    }
  };

  const riskPath = useMemo(() => {
    const points = Array.from({ length: 28 }).map((_, index) => {
      const x = (index / 27) * 100;
      const wave = Math.sin(index * 0.45 + averageRisk * 4) * 0.06;
      const signal = Math.max(0, Math.min(1, averageRisk + wave + (selectedZone?.predictedRisk ?? 0.42) * 0.08));
      const y = 42 - signal * 34;
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    });
    return points.join(" ");
  }, [averageRisk, selectedZone?.predictedRisk]);

  return (
    <div className={clsx("h-screen bg-grid text-zinc-100 selection:bg-cyan-400/30", nightMode && "night-tint")}>
      <header className="mx-4 mt-4 space-y-3">
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-cyan-300/80">Sentient Mobility Grid</p>
            <h1 className="text-xl font-semibold text-white">Command Center</h1>
            <p className="text-xs text-zinc-300">{statusMessage}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="action-btn action-btn-ripple" onClick={() => submitSimulation("accident", 0.7)}>
              <Siren size={16} />
              Simulate Accident
            </button>
            <button className="action-btn action-btn-ripple" onClick={() => submitSimulation("crowd_surge", 0.64)}>
              <UsersRound size={16} />
              Simulate Crowd Surge
            </button>
            <button className="action-btn action-btn-ripple" onClick={() => setNightMode((value) => !value)}>
              <MoonStar size={16} />
              Night Mode
            </button>
            <button className="action-btn action-btn-ripple" onClick={() => setHighSafetyMode((value) => !value)}>
              <ShieldCheck size={16} />
              {highSafetyMode ? "Normal Safety Mode" : "High Safety Mode"}
            </button>
          </div>
        </div>
        <div className="glass-panel flex flex-wrap items-center gap-3 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 text-zinc-200">
            <span className={clsx("status-dot", systemStatus !== "Stable" && "status-dot-warn")} />
            {systemStatus}
          </span>
          <span className="text-zinc-300">|</span>
          <span className="inline-flex items-center gap-1.5 text-zinc-200">
            <AlertTriangle size={13} className="text-amber-300" />
            {activeAlertsCount} Alerts
          </span>
          <span className="text-zinc-300">|</span>
          <span className="inline-flex items-center gap-1.5 text-zinc-200">
            <BrainCircuit size={13} className="text-cyan-300" />
            Confidence: <AnimatedNumber value={aiConfidence * 100} />
          </span>
          <span className="text-zinc-300">|</span>
          <span className="inline-flex items-center gap-1.5 text-zinc-200">
            <Sparkles size={13} className="text-fuchsia-300" />
            Digital Twin Active
          </span>
        </div>
      </header>

      <main className="grid h-[calc(100vh-10.9rem)] grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,7fr)_minmax(360px,3fr)]">
        <section className="glass-panel relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 z-10 opacity-70">
            {particleSeed.map((particle) => (
              <span
                key={particle.id}
                className="data-particle"
                style={
                  {
                    left: particle.left,
                    top: particle.top,
                    width: particle.size,
                    height: particle.size,
                    animationDelay: particle.delay,
                    animationDuration: particle.duration,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <div className="ai-shimmer-wrap w-56">
                <p className="mb-2 text-sm text-zinc-300">AI analyzing route intelligence...</p>
                <div className="ai-shimmer h-1.5 rounded-full" />
              </div>
            </div>
          ) : (
            <Map
              initialViewState={{ latitude: center.latitude, longitude: center.longitude, zoom: 12.2 }}
              mapStyle={mapStyleForMode(nightMode)}
              reuseMaps
              attributionControl={false}
              style={{ width: "100%", height: "100%" }}
            >
              <NavigationControl position="top-right" showCompass />
              <Marker latitude={center.latitude} longitude={center.longitude} anchor="center">
                <motion.div
                  className="user-marker"
                  animate={{ scale: [1, 1.2, 1], opacity: [0.45, 1, 0.45] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                />
              </Marker>
              {zones.map((zone) => (
                <Marker key={zone.id} latitude={zone.latitude} longitude={zone.longitude} anchor="center">
                  <motion.button
                    className={clsx(
                      "zone-marker",
                      zone.riskLevel === "high" && "zone-marker-high",
                      zone.id === selectedZone?.id && "zone-marker-selected",
                    )}
                    style={{ borderColor: riskColor(zone.riskLevel) }}
                    onClick={() => setSelectedZoneId(zone.id)}
                    animate={{
                      boxShadow:
                        zone.riskLevel === "high"
                          ? "0 0 22px rgba(255,53,94,0.85)"
                          : `0 0 16px ${riskColor(zone.riskLevel)}88`,
                    }}
                    transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <span className="sr-only">{zone.name}</span>
                    <motion.span
                      className={clsx("zone-aura", zone.riskLevel === "high" && "zone-aura-high")}
                      style={{ borderColor: `${riskColor(zone.riskLevel)}66` }}
                      animate={{ scale: zone.riskLevel === "high" ? [1, 1.35, 1] : [1, 1.12, 1] }}
                      transition={{
                        duration: zone.riskLevel === "high" ? 2.2 : 3.2,
                        ease: "easeInOut",
                        repeat: Infinity,
                      }}
                    />
                    <motion.span
                      className="zone-core"
                      style={{ backgroundColor: riskColor(zone.riskLevel) }}
                      animate={{ scale: zone.riskLevel === "high" ? [1, 1.22, 1] : 1 }}
                      transition={{
                        duration: zone.riskLevel === "high" ? 1.6 : 0.15,
                        ease: "easeOut",
                        repeat: zone.riskLevel === "high" ? Infinity : 0,
                      }}
                    />
                  </motion.button>
                </Marker>
              ))}
            </Map>
          )}
          <AnimatePresence>
            {mapFlashColor ? (
              <motion.div
                key={mapFlashColor}
                className="pointer-events-none absolute inset-0 z-20"
                style={{ background: `radial-gradient(circle at 58% 48%, ${mapFlashColor}, transparent 62%)` }}
                initial={{ opacity: 0.65 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                onAnimationComplete={() => setMapFlashColor(null)}
              />
            ) : null}
          </AnimatePresence>
        </section>

        <aside className="grid grid-rows-[1.1fr_1fr_1fr] gap-4 overflow-hidden">
          <motion.section
            className="glass-panel p-4"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Zone Intelligence</h2>
              <span className="text-xs text-zinc-400">{selectedZone?.id ?? "No zone selected"}</span>
            </div>
            {selectedZone ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedZone.id}
                  initial={{ opacity: 0, transform: "translateY(10px) scale(0.98)" }}
                  animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
                  exit={{ opacity: 0, transform: "translateY(-6px) scale(0.98)" }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <RiskRing riskScore={selectedZone.riskScore} />
                    <div>
                      <h3 className="text-lg font-semibold text-white">{selectedZone.name}</h3>
                      <p className="text-sm text-zinc-300">
                        Current Risk:{" "}
                        <AnimatedNumber
                          className="font-semibold"
                          value={selectedZone.riskScore * 100}
                          decimals={1}
                          style={{ color: riskColor(selectedZone.riskLevel) }}
                        />
                      </p>
                      <p className="text-sm text-zinc-300">
                        Predicted: <AnimatedNumber value={selectedZone.predictedRisk * 100} decimals={1} />
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-200">
                    <span className="font-semibold text-zinc-100">Risk drivers:</span>
                  </p>
                  <div className="space-y-1.5">
                    {(selectedZone.aiBullets?.length
                      ? selectedZone.aiBullets
                      : [
                          "Low lighting across connector lanes",
                          "Traffic surge from event egress",
                          "Recent incident clusters in adjacent sectors",
                        ]
                    ).map((reason) => (
                      <p key={reason} className="text-xs text-zinc-400">
                        • {reason}
                      </p>
                    ))}
                  </div>
                  <div className="mt-2">
                    <div className="mb-1 flex items-center justify-between text-xs text-zinc-300">
                      <span>Confidence score</span>
                      <span>{Math.round(selectedZone.confidenceScore * 100)}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300"
                        initial={{ width: "0%" }}
                        animate={{ width: `${selectedZone.confidenceScore * 100}%` }}
                        transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                      />
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <p className="text-sm text-zinc-400">Select a zone to inspect live diagnostics.</p>
            )}
          </motion.section>

          <motion.section
            className="glass-panel p-4"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05, duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="mb-2 flex items-center gap-2">
              <Route size={16} className="text-cyan-300" />
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Route Comparison</h2>
            </div>
            <div className="mb-2 grid grid-cols-2 gap-2">
              <input
                className="input-field"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                placeholder="Source"
              />
              <input
                className="input-field"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                placeholder="Destination"
              />
            </div>
            <label className="mb-3 block text-xs text-zinc-400">
              Time slider: +{timeHorizon} min risk horizon
              <input
                type="range"
                min={0}
                max={120}
                step={5}
                value={timeHorizon}
                onChange={(event) => setTimeHorizon(Number(event.target.value))}
                className="mt-1 w-full accent-cyan-300"
              />
            </label>
            {routesLoading ? (
              <div className="ai-shimmer-wrap mb-2">
                <p className="mb-2 text-xs text-zinc-300">AI analyzing route...</p>
                <div className="ai-shimmer h-1.5 rounded-full" />
              </div>
            ) : null}
            <div className="space-y-2 overflow-auto pr-1">
              <AnimatePresence>
                {routeOptions.map((option, idx) => (
                  <motion.div
                    key={option.id}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    className={clsx(
                      "rounded-lg border p-2 transition-transform duration-200 hover:scale-[1.01]",
                      option.safest ? "route-safe route-safe-glow" : "route",
                    )}
                  >
                    <p className="text-xs text-zinc-300">{option.name}</p>
                    <p className="text-sm text-zinc-100">
                      ETA {option.etaMinutes} min • Risk <AnimatedNumber value={option.riskScore * 100} />
                    </p>
                    <p className="text-xs text-zinc-400">{option.recommendation}</p>
                    {option.safest ? <p className="mt-1 text-[10px] font-semibold text-emerald-300">Recommended</p> : null}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.section>

          <motion.section
            className="glass-panel p-4"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08, duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Live Alert Feed</h2>
            <div className="max-h-[220px] space-y-2 overflow-auto pr-1">
              <AnimatePresence>
                {events.slice(0, 10).map((event, index) => (
                  <motion.div
                    key={event.id ?? `${event.zone_id}-${event.created_at}-${index}`}
                    initial={{ opacity: 0, x: 22 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 22 }}
                    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    className={clsx(
                      "rounded-md border p-2",
                      event.severity > 0.62
                        ? "border-red-300/30 bg-red-400/8 alert-flash-red"
                        : "border-amber-200/20 bg-amber-200/7 alert-flash-yellow",
                    )}
                  >
                    <p className="flex items-center gap-2 text-xs text-zinc-200">
                      <BellRing size={12} className={event.severity > 0.62 ? "text-red-300" : "text-amber-300"} />
                      <span className="font-semibold">{eventTimestamp(event)}</span> - {eventLabel(event)}
                    </p>
                    <p className="text-xs text-zinc-400">Severity {(event.severity * 100).toFixed(0)}%</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.section>
        </aside>
      </main>

      <footer className="pointer-events-none absolute bottom-5 left-5 glass-panel px-3 py-2.5">
        <p className="text-[11px] text-zinc-300">Digital Twin Risk Trend</p>
        <svg viewBox="0 0 100 45" className="h-12 w-56">
          <path d={riskPath} fill="none" stroke="#2BC9FF" strokeWidth="1.5" />
          <path d={`${riskPath} L100,45 L0,45 Z`} fill="url(#riskArea)" opacity="0.22" />
          <defs>
            <linearGradient id="riskArea" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2BC9FF" />
              <stop offset="100%" stopColor="#00FFB2" />
            </linearGradient>
          </defs>
        </svg>
      </footer>
    </div>
  );
}
