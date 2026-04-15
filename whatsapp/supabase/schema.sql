create extension if not exists "uuid-ossp";

create table if not exists public.zones (
  id text primary key,
  zone_id text unique,
  name text not null,
  risk_score numeric default 0,
  trend text default 'Stable',
  reasons text[] default '{}',
  lighting_score numeric default 50,
  traffic_level numeric default 50,
  latitude double precision,
  longitude double precision,
  updated_at timestamptz default now()
);

create table if not exists public.routes (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  route_name text,
  origin text not null,
  destination text not null,
  eta_minutes integer not null,
  risk_score numeric default 0,
  reason text,
  lighting_score numeric default 50,
  created_at timestamptz default now()
);

create table if not exists public.events (
  id uuid primary key default uuid_generate_v4(),
  zone_id text references public.zones(id),
  risk_score numeric default 0,
  event_type text not null,
  message text,
  created_at timestamptz default now()
);

create index if not exists idx_zones_name on public.zones using gin (to_tsvector('simple', coalesce(name, '')));
create index if not exists idx_routes_origin_destination on public.routes(origin, destination);
create index if not exists idx_events_created_at on public.events(created_at);
create index if not exists idx_events_zone on public.events(zone_id);

alter publication supabase_realtime add table public.events;
