# Unified Supabase Backend (Production Scaffold)

This backend supports:
- React Native / Expo app
- Next.js web app
- WhatsApp chatbot via Twilio webhook
- NFC-based interactions

## 1) Full SQL Schema + RLS

Run the migration:

- `supabase/migrations/202604150001_unified_backend.sql`

It includes:
- Normalized tables: `users`, `profiles`, `devices`, `nfc_tags`, `interactions`, `messages`, `notifications`
- Enum-backed constraints for role/type/source/platform
- Indexes for scale on user/time access patterns
- Triggered `updated_at` maintenance
- Realtime publication for `notifications`, `messages`, `interactions`
- Storage buckets and policies for `images`, `documents`, `logs`
- Analytics view: `analytics_daily`
- RLS enabled on all app tables with:
  - User-only access to own rows
  - Admin full access using `public.is_admin()`
- Rate limiting primitive:
  - `public.api_rate_limits` table
  - `public.check_rate_limit(...)` function

## 2) Auth System

Implemented in Edge Functions:
- Email/password signup + login
- OTP login (`signInWithOtp`) for WhatsApp-first users
- JWT-based session tokens from Supabase Auth
- Role-based control via `users.role` + RLS + admin checks in privileged functions

## 3) Edge Functions / API Structure

Supabase endpoints:
- `POST /functions/v1/auth-signup` -> logical route `/auth/signup`
- `POST /functions/v1/auth-login` -> logical route `/auth/login`
- `GET|PUT /functions/v1/user-profile` -> logical route `/user/profile`
- `POST /functions/v1/nfc-scan` -> logical route `/nfc/scan`
- `POST /functions/v1/chat-process` -> logical route `/chat/process`
- `POST /functions/v1/notifications-send` -> logical route `/notifications/send`
- `POST /functions/v1/twilio-webhook` -> WhatsApp incoming webhook

> If you need exact REST paths (`/auth/login`, etc.), place a lightweight API gateway (Next.js API routes, Cloudflare, Nginx, or Twilio rewrite) in front and map them to these function names.

## 4) Twilio WhatsApp Bot

`supabase/functions/twilio-webhook/index.ts`:
- Accepts Twilio form-encoded webhook payload
- Verifies `x-twilio-signature` using `TWILIO_AUTH_TOKEN` and `TWILIO_WEBHOOK_URL`
- Stores incoming message in `messages`
- Reads recent message history for context
- Calls OpenAI Chat Completions
- Stores generated response and interaction log
- Returns TwiML XML response to Twilio

## 5) OpenAI Integration

Used by:
- `chat-process` (app/web/whatsapp authenticated chats)
- `twilio-webhook` (WhatsApp inbound)

Config:
- `OPENAI_API_KEY`
- `OPENAI_MODEL` (default: `gpt-4.1-mini`)

Conversation context strategy:
- Pull recent rows from `messages`
- Reconstruct user/assistant turns
- Generate response and persist it for future context

## 6) Realtime Features

Enabled in SQL by adding to `supabase_realtime` publication:
- `notifications` (live alerts)
- `messages` (chat updates)
- `interactions` (NFC/chat event streams)

Client subscription examples:
- Mobile/web subscribe to `notifications` where `user_id = auth.uid()`
- Admin dashboard subscribe to `interactions` for live NFC scan feed

## 7) Sample Requests / Responses

### Signup (`/auth/signup`)

Request:
```json
{
  "email": "alice@example.com",
  "password": "SecurePass123!",
  "name": "Alice",
  "phone": "+14155550123"
}
```

Response:
```json
{
  "user": { "id": "uuid", "email": "alice@example.com" },
  "session": { "access_token": "jwt..." },
  "message": "Signup successful"
}
```

### Login (password) (`/auth/login`)

Request:
```json
{
  "method": "password",
  "email": "alice@example.com",
  "password": "SecurePass123!"
}
```

Response:
```json
{
  "user": { "id": "uuid" },
  "session": { "access_token": "jwt..." },
  "access_token": "jwt...",
  "refresh_token": "refresh..."
}
```

### Login (OTP) (`/auth/login`)

Request:
```json
{
  "method": "otp",
  "phone": "+14155550123"
}
```

Response:
```json
{
  "message": "OTP sent successfully",
  "phone": "+14155550123"
}
```

### Profile (`/user/profile`)

`GET` response:
```json
{
  "user": {
    "id": "uuid",
    "name": "Alice",
    "email": "alice@example.com",
    "phone": "+14155550123",
    "role": "user"
  },
  "profile": {
    "avatar_url": "https://...",
    "bio": "Builder",
    "preferences": { "theme": "dark" }
  }
}
```

`PUT` request:
```json
{
  "name": "Alice Smith",
  "bio": "New bio",
  "preferences": { "theme": "light", "language": "en" }
}
```

### NFC Scan (`/nfc/scan`)

Request:
```json
{
  "tag_uid": "04AABBCCDD11",
  "source": "nfc"
}
```

Response:
```json
{
  "tag": {
    "id": "uuid",
    "uid": "04AABBCCDD11",
    "linked_user_id": "uuid",
    "metadata": { "action": "open_profile" }
  },
  "action": "open_profile"
}
```

### Chat Process (`/chat/process`)

Request:
```json
{
  "platform": "app",
  "message": "Summarize my latest activity."
}
```

Response:
```json
{
  "message_id": "uuid",
  "response": "Here is a concise summary of your recent activity..."
}
```

### Notifications Send (`/notifications/send`, admin only)

Request:
```json
{
  "user_id": "target-user-uuid",
  "title": "Action Required",
  "body": "Please complete NFC onboarding."
}
```

Response:
```json
{
  "notification": {
    "id": "uuid",
    "user_id": "target-user-uuid",
    "title": "Action Required",
    "body": "Please complete NFC onboarding.",
    "read": false
  }
}
```

### Twilio Webhook

Twilio sends form fields (example):
- `From=whatsapp:+14155550123`
- `Body=Hello`
- `MessageSid=SMxxxx`

Response (TwiML):
```xml
<Response>
  <Message>Hello! How can I help you today?</Message>
</Response>
```

## 8) Folder Structure

```text
backend/
├─ .env.example
├─ README.md
└─ supabase/
   ├─ config.toml
   ├─ migrations/
   │  └─ 202604150001_unified_backend.sql
   └─ functions/
      ├─ _shared/
      │  ├─ env.ts
      │  ├─ http.ts
      │  ├─ security.ts
      │  └─ supabase.ts
      ├─ auth-login/
      │  └─ index.ts
      ├─ auth-signup/
      │  └─ index.ts
      ├─ user-profile/
      │  └─ index.ts
      ├─ nfc-scan/
      │  └─ index.ts
      ├─ chat-process/
      │  └─ index.ts
      ├─ notifications-send/
      │  └─ index.ts
      └─ twilio-webhook/
         └─ index.ts
```

## Deploy Notes

1. Set env vars from `.env.example`.
2. Run migration in Supabase SQL editor or via CLI.
3. Deploy functions:
   - `supabase functions deploy auth-signup`
   - `supabase functions deploy auth-login`
   - `supabase functions deploy user-profile`
   - `supabase functions deploy nfc-scan`
   - `supabase functions deploy chat-process`
   - `supabase functions deploy notifications-send`
   - `supabase functions deploy twilio-webhook`
4. Configure Twilio WhatsApp webhook URL:
   - `https://<project-ref>.functions.supabase.co/twilio-webhook`

