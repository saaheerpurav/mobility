# Sentient Mobility Grid

Production-ready Expo + React Native app for AI-powered mobility safety intelligence.

## Features

- Real-time map routes with ETA, distance, and risk score
- AI risk engine with predictive risk (15/30 min timeline)
- NFC zone scan flow with zone intelligence full-screen modal
- Live risk heatmap with pulsing high-risk zones
- Ride monitoring mode with safety alerts and route re-evaluation
- Panic button with Supabase panic event logging
- Personalization modes: Safety First, Fastest, Balanced
- Offline-first zone cache fallback for NFC scans
- Voice query simulation: "Is this route safe?"

## Stack

- Expo + React Native + TypeScript
- Zustand state management
- Supabase backend (`zones`, `routes`, `nfc_tags`, `panic_events`)
- `react-native-maps` for map and route overlays
- `react-native-nfc-manager` for NFC tag scanning
- `react-native-reanimated` for smooth transitions
- Expo Location, Haptics, AV (alert feedback)

## Run

```bash
npm install
npm run start
```

## Backend Setup (Supabase)

1. Add env vars in `.env` (already scaffolded):

```bash
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
EXPO_PUBLIC_MAPBOX_TOKEN=...
```

2. Run SQL bootstrap in Supabase SQL editor:
   - `supabase/schema.sql`

3. Restart app:

```bash
npx expo start -c
```

## Build Notes

- NFC requires a development build/device support (Expo Go has limitations for NFC).
- App automatically falls back to `services/mockData.ts` if Supabase has no rows yet.
