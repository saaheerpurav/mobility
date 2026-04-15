const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MODEL = "gpt-4o-mini";

function timeOfDay() {
  const h = new Date().getHours();
  if (h < 6) return "early morning (very light traffic)";
  if (h < 10) return "morning rush hour";
  if (h < 12) return "late morning";
  if (h < 14) return "afternoon";
  if (h < 18) return "evening rush hour";
  if (h < 21) return "evening";
  return "night";
}

function parseField(text, key) {
  const match = text.match(new RegExp(`${key}:\\s*(.+)`));
  return match ? match[1].trim() : null;
}

async function callOpenAI(prompt) {
  if (!OPENAI_API_KEY) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 200,
      temperature: 0.4,
      messages: [{ role: "user", content: prompt }]
    })
  });

  if (!res.ok) return null;
  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() ?? null;
}

async function generateAIRoute(origin, destination, mode = "safe") {
  const prompt = `You are a Bangalore mobility AI assistant. A user wants a route from "${origin}" to "${destination}" in Bangalore, India.
Mode: ${mode === "fast" ? "FASTEST (prioritise speed)" : "SAFEST (prioritise safety and lighting)"}
Current time: ${timeOfDay()}

Use your knowledge of real Bangalore roads, highways, and landmarks.
Reply ONLY in this exact format with no extra text:
ROUTE_NAME: <main road or highway>
VIA: <2-3 real landmarks/roads separated by →>
ETA: <realistic integer minutes>
RISK: <integer 0-100, lower is safer>
REASON: <one sentence max 15 words explaining why this route>`;

  const text = await callOpenAI(prompt);
  if (!text) return null;

  const eta = parseInt(parseField(text, "ETA")) || 35;
  const risk = parseInt(parseField(text, "RISK")) || 20;
  const routeName = parseField(text, "ROUTE_NAME") || `${origin} to ${destination}`;
  const via = parseField(text, "VIA");
  const reason = parseField(text, "REASON") || "AI-optimised route for your selected mode.";

  return {
    id: "ai_generated",
    name: routeName,
    origin,
    destination,
    etaMinutes: eta,
    riskScore: risk,
    reason: via ? `Via ${via}. ${reason}` : reason,
    lightingScore: mode === "fast" ? 62 : 82
  };
}

async function generateAIZone(zoneName) {
  const prompt = `You are a Bangalore safety intelligence AI. Analyse the safety and traffic conditions for "${zoneName}" in Bangalore, India.
Current time: ${timeOfDay()}

Use your knowledge of this area's typical road conditions, crime/safety profile, and traffic patterns.
Reply ONLY in this exact format with no extra text:
RISK_SCORE: <integer 0-100, higher is more dangerous>
TREND: <Stable|Increasing|Decreasing>
REASON1: <short phrase, max 6 words>
REASON2: <short phrase, max 6 words>
LIGHTING: <integer 0-100, higher is better lit>
TRAFFIC: <integer 0-100, higher is more congested>`;

  const text = await callOpenAI(prompt);
  if (!text) return null;

  const risk = parseInt(parseField(text, "RISK_SCORE")) || 30;
  const trend = parseField(text, "TREND") || "Stable";
  const r1 = parseField(text, "REASON1");
  const r2 = parseField(text, "REASON2");
  const lighting = parseInt(parseField(text, "LIGHTING")) || 65;
  const traffic = parseInt(parseField(text, "TRAFFIC")) || 50;

  return {
    id: "ai_zone",
    name: zoneName,
    riskScore: risk,
    trend,
    reasons: [r1, r2].filter(Boolean),
    lightingScore: lighting,
    trafficLevel: traffic,
    updatedAt: new Date().toISOString()
  };
}

module.exports = { generateAIRoute, generateAIZone };
