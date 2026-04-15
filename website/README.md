# Sentient Mobility Grid - Command Center

Cinematic real-time command dashboard built with Next.js App Router + Supabase realtime.

## What It Includes

- Live city map with zone risk visualization (high/medium/low), pulsing high-risk markers, and smooth risk transitions
- Supabase integration for `zones` + `events` tables with realtime subscriptions
- Event simulation engine (`Simulate Accident`, `Simulate Crowd Surge`, `Night Mode`, `High Safety Mode`)
- Zone intelligence side panel: current risk, predicted risk, AI explanation, and recent events
- Route comparison panel with ETA/risk/recommendation and safest route highlighting
- Live alert feed with realtime event updates
- NFC management panel to create zones and generate NFC payload IDs
- Digital twin effects: continuous risk drift and live risk trend graph

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

```bash
cp .env.example .env.local
```

Then set these values in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_MAPBOX_TOKEN`

3. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase Setup

Minimum tables used by the app:

### `zones`
- `zone_id` (text)
- `name` (text)
- `risk_score` (float)
- `predicted_risk` (float)
- Optional: `latitude`, `longitude`, `ai_explanation`, `recent_events`, `confidence_score`

### `events`
- `zone_id` (text)
- `type` (text)
- `severity` (float)
- `created_at` (timestamp, default now)

Enable Realtime on both tables in Supabase so map + alert feed update instantly.

## Production Notes

- The UI gracefully falls back to a non-map zone grid if Mapbox token is missing.
- Realtime channel listens for updates on both `zones` and `events`.
- For strict production hardening, add Supabase RLS policies and role-scoped auth.
