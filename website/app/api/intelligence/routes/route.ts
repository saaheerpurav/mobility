import { NextResponse } from "next/server";
import type { ZoneViewModel } from "@/lib/types";

type Body = {
  source: string;
  destination: string;
  timeHorizon: number;
  highSafetyMode: boolean;
  zones: ZoneViewModel[];
};

type Coordinates = [number, number];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const geocode = async (query: string): Promise<Coordinates | null> => {
  const encoded = encodeURIComponent(query);
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encoded}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "SentientMobilityGrid/1.0",
    },
    cache: "no-store",
  });

  if (!response.ok) return null;
  const data = (await response.json()) as Array<{ lat: string; lon: string }>;
  if (!Array.isArray(data) || data.length === 0) return null;

  const lat = Number(data[0].lat);
  const lon = Number(data[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return [lon, lat];
};

const distanceToSegment = (p: Coordinates, a: Coordinates, b: Coordinates) => {
  const [px, py] = p;
  const [ax, ay] = a;
  const [bx, by] = b;
  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
};

const routeRisk = (coordinates: Coordinates[], zones: ZoneViewModel[], timeHorizon: number, highSafetyMode: boolean) => {
  if (coordinates.length < 2 || zones.length === 0) return 0.35;
  let weightedRisk = 0;
  let weightedCount = 0;

  zones.forEach((zone) => {
    const zonePoint: Coordinates = [zone.longitude, zone.latitude];
    let minDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < coordinates.length - 1; i += 1) {
      const dist = distanceToSegment(zonePoint, coordinates[i], coordinates[i + 1]);
      if (dist < minDistance) minDistance = dist;
    }

    const influenceRadius = 0.018;
    if (minDistance <= influenceRadius) {
      const influence = 1 - minDistance / influenceRadius;
      weightedRisk += zone.riskScore * influence;
      weightedCount += influence;
    }
  });

  const base = weightedCount > 0 ? weightedRisk / weightedCount : 0.35;
  const horizonFactor = timeHorizon * 0.0018;
  const safetyModifier = highSafetyMode ? -0.08 : 0;
  return clamp(base + horizonFactor + safetyModifier);
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const sourceText = body.source?.trim();
    const destinationText = body.destination?.trim();
    const zones = Array.isArray(body.zones) ? body.zones : [];
    const timeHorizon = Number(body.timeHorizon ?? 30);
    const highSafetyMode = Boolean(body.highSafetyMode);

    if (!sourceText || !destinationText) {
      return NextResponse.json({ error: "source and destination are required." }, { status: 400 });
    }

    const [sourceCoord, destinationCoord] = await Promise.all([geocode(sourceText), geocode(destinationText)]);
    if (!sourceCoord || !destinationCoord) {
      return NextResponse.json({ error: "Unable to geocode source/destination." }, { status: 422 });
    }

    const alternativesUrl =
      `https://router.project-osrm.org/route/v1/driving/${sourceCoord[0]},${sourceCoord[1]};` +
      `${destinationCoord[0]},${destinationCoord[1]}?alternatives=true&steps=false&overview=full&geometries=geojson`;

    const routeRes = await fetch(alternativesUrl, { cache: "no-store" });
    if (!routeRes.ok) {
      return NextResponse.json({ error: "Route provider request failed." }, { status: 502 });
    }

    const routeData = (await routeRes.json()) as {
      routes?: Array<{ duration: number; distance: number; geometry: { coordinates: Coordinates[] } }>;
    };
    const rawRoutes = routeData.routes ?? [];
    if (rawRoutes.length === 0) {
      return NextResponse.json({ error: "No routes available." }, { status: 422 });
    }

    const options = rawRoutes.slice(0, 3).map((route, index) => {
      const riskScore = routeRisk(route.geometry.coordinates, zones, timeHorizon, highSafetyMode);
      const etaMinutes = Math.max(1, Math.round(route.duration / 60));

      return {
        id: `r${index + 1}`,
        name: `${sourceText} -> ${destinationText} (${["Primary", "Shielded", "Adaptive"][index] ?? `Option ${index + 1}`})`,
        etaMinutes,
        riskScore,
        recommendation:
          riskScore <= 0.4
            ? "Safer due to better lighting and low congestion along this path."
            : riskScore <= 0.65
              ? "Balanced corridor with moderate incident exposure."
              : "High-risk exposure detected; only use when speed is critical.",
        safest: false,
      };
    });

    const safestScore = Math.min(...options.map((option) => option.riskScore));
    const computed = options.map((option) => ({ ...option, safest: option.riskScore === safestScore }));

    return NextResponse.json({ routes: computed }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Unable to compute routes.", details: (error as Error).message },
      { status: 500 },
    );
  }
}
