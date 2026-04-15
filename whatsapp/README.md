# Sentient Mobility Grid - WhatsApp Bot

Production-ready WhatsApp chatbot built with Twilio + Node.js + Supabase.

## Features

- Twilio WhatsApp webhook handler (sandbox/API ready)
- Supabase-powered zone, route, and event intelligence
- Intent parsing for safety, risk, traffic, route, and mode commands
- Live location support (lat/lng from WhatsApp location pin)
- Session memory (last query, location, mode)
- Real-time high-risk alert push to active users
- Clean, emoji-friendly response formatting

## Project Structure

- `server.js` - Express app, health route, Twilio webhook validation
- `routes/webhook.js` - Incoming WhatsApp message handling
- `services/supabase.js` - Supabase access layer
- `services/alertService.js` - Event polling and proactive alerts
- `services/sessionStore.js` - In-memory user session state
- `utils/parser.js` - Keyword/regex intent parsing
- `utils/responseBuilder.js` - Response templates
- `utils/riskEngine.js` - Risk scoring and route selection helpers

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Fill `.env` with:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_NUMBER` (e.g., `whatsapp:+14155238886` for sandbox)
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

4. Start server:

```bash
npm start
```

5. (Recommended) Create schema in Supabase SQL editor:

- Run `supabase/schema.sql`
- Run `supabase/seed.sql` for demo-ready zone/route/event data

## Twilio Webhook

Set your Twilio WhatsApp webhook URL to:

`https://<your-domain>/webhook/twilio`

For local testing, tunnel with ngrok or Cloudflare tunnel and use the HTTPS URL.

## Supported Queries

- `Is MG Road safe?`
- `Safe route from A to B`
- `Traffic near me`
- `Check risk in zone_21`
- `Set mode to safe`
- `Set mode to fastest`

### Demo Data Quick Check

After running `supabase/seed.sql`, these should return rich responses:

- `Check risk in zone_21`
- `Is MG Road safe?`
- `Safe route from MG Road to Indiranagar`

## Supabase Tables (Expected)

### `zones`

- `id` or `zone_id` (text)
- `name` (text)
- `risk_score` (number)
- `trend` (text)
- `reasons` (text[] or text)
- `lighting_score` (number)
- `traffic_level` (number)
- `latitude` (number)
- `longitude` (number)
- `updated_at` (timestamp)

### `routes`

- `id` (text/uuid)
- `name` or `route_name` (text)
- `origin` (text)
- `destination` (text)
- `eta_minutes` (number)
- `risk_score` (number)
- `reason` (text)
- `lighting_score` (number)

### `events`

- `id` (text/uuid)
- `zone_id` (text)
- `risk_score` (number)
- `event_type` (text)
- `message` (text)
- `created_at` (timestamp)

## Demo Readiness Notes

- Keep `TWILIO_WEBHOOK_VALIDATE=false` for quick local demos
- Set to `true` in production with correctly configured public URL
- Alert system subscribes to realtime `events` inserts and also runs polling fallback
- Add persistent session storage in Supabase if you need state across restarts
