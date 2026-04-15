import { NextResponse } from "next/server";
import { buildExplanation } from "@/lib/intelligence";
import type { EventRecord, ZoneViewModel } from "@/lib/types";

type Body = {
  zone: ZoneViewModel;
  events: EventRecord[];
};

const aiExplanation = async (zone: ZoneViewModel, events: EventRecord[]) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const prompt = {
    zone: zone.name,
    riskScore: zone.riskScore,
    predictedRisk: zone.predictedRisk,
    recentEvents: events.slice(0, 4).map((event) => ({
      type: event.type,
      severity: event.severity,
      createdAt: event.created_at,
    })),
  };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You are a city safety intelligence assistant. Respond with strict JSON: {\"summary\": string, \"bullets\": string[3]}",
        },
        {
          role: "user",
          content: `Generate concise risk reasoning for this zone payload: ${JSON.stringify(prompt)}`,
        },
      ],
    }),
    cache: "no-store",
  });

  if (!response.ok) return null;
  const payload = (await response.json()) as { output_text?: string };
  if (!payload.output_text) return null;

  try {
    const parsed = JSON.parse(payload.output_text) as { summary?: string; bullets?: string[] };
    if (typeof parsed.summary !== "string" || !Array.isArray(parsed.bullets) || parsed.bullets.length === 0) {
      return null;
    }
    return {
      summary: parsed.summary,
      bullets: parsed.bullets.slice(0, 3).map(String),
    };
  } catch {
    return null;
  }
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const zone = body.zone;
    const events = Array.isArray(body.events) ? body.events : [];

    if (!zone?.id) {
      return NextResponse.json({ error: "Missing zone payload." }, { status: 400 });
    }

    const zoneEvents = events.filter((event) => event.zone_id === zone.id);
    const generated = await aiExplanation(zone, zoneEvents);
    const explanation = generated ?? buildExplanation(zone, zoneEvents);

    return NextResponse.json(explanation, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Unable to generate explanation.", details: (error as Error).message },
      { status: 500 },
    );
  }
}
