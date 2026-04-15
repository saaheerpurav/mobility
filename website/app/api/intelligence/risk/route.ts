import { NextResponse } from "next/server";
import { recomputeZoneRisk } from "@/lib/intelligence";
import { getServerSupabaseClient } from "@/lib/server/supabase-admin";
import type { EventRecord, ZoneViewModel } from "@/lib/types";

type Body = {
  zones: ZoneViewModel[];
  events: EventRecord[];
  highSafetyMode?: boolean;
  persist?: boolean;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const zones = Array.isArray(body.zones) ? body.zones : [];
    const events = Array.isArray(body.events) ? body.events : [];
    const highSafetyMode = Boolean(body.highSafetyMode);
    const computedZones = recomputeZoneRisk(zones, events, highSafetyMode);

    if (body.persist && computedZones.length > 0) {
      const supabase = getServerSupabaseClient();
      if (supabase) {
        await Promise.all(
          computedZones.map((zone) =>
            supabase
              .from("zones")
              .update({
                risk_score: zone.riskScore,
                predicted_risk: zone.predictedRisk,
                ai_explanation: zone.aiExplanation,
                recent_events: zone.recentEvents,
                confidence_score: zone.confidenceScore,
              })
              .eq("zone_id", zone.id),
          ),
        );
      }
    }

    return NextResponse.json({ zones: computedZones }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Unable to recompute risk.", details: (error as Error).message },
      { status: 500 },
    );
  }
}
