-- Sentient Mobility Grid backend schema
-- Run this SQL in Supabase SQL editor for a complete backend setup.

create extension if not exists "uuid-ossp";

create table if not exists public.zones (
  id text primary key,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_m integer not null default 500,
  crime double precision not null check (crime >= 0 and crime <= 1),
  traffic double precision not null check (traffic >= 0 and traffic <= 1),
  lighting double precision not null check (lighting >= 0 and lighting <= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.routes (
  id text primary key,
  label text not null,
  eta_mins integer not null,
  distance_km double precision not null,
  zone_ids text[] not null default '{}',
  coordinates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nfc_tags (
  id uuid primary key default uuid_generate_v4(),
  tag_payload text unique not null,
  zone_id text not null references public.zones(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.panic_events (
  id uuid primary key default uuid_generate_v4(),
  latitude double precision not null,
  longitude double precision not null,
  risk double precision not null,
  mode text not null,
  created_at timestamptz not null default now()
);

alter table public.zones enable row level security;
alter table public.routes enable row level security;
alter table public.nfc_tags enable row level security;
alter table public.panic_events enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'zones' and policyname = 'public zones read'
  ) then
    create policy "public zones read" on public.zones for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'routes' and policyname = 'public routes read'
  ) then
    create policy "public routes read" on public.routes for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'nfc_tags' and policyname = 'public nfc read'
  ) then
    create policy "public nfc read" on public.nfc_tags for select using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'panic_events' and policyname = 'public panic insert'
  ) then
    create policy "public panic insert" on public.panic_events for insert with check (true);
  end if;
end $$;

insert into public.zones (id, name, latitude, longitude, radius_m, crime, traffic, lighting)
values
  ('zone-downtown', 'Downtown Core', 12.9669, 77.6068, 650, 0.62, 0.75, 0.42),
  ('zone-riverside', 'Riverside Link', 12.9528, 77.6134, 540, 0.35, 0.45, 0.74),
  ('zone-techpark', 'Tech Park Loop', 12.9424, 77.6298, 500, 0.44, 0.59, 0.67),
  ('zone-market', 'Market Connector', 12.9595, 77.5908, 580, 0.55, 0.68, 0.50)
on conflict (id) do update
set
  name = excluded.name,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  radius_m = excluded.radius_m,
  crime = excluded.crime,
  traffic = excluded.traffic,
  lighting = excluded.lighting,
  updated_at = now();

insert into public.routes (id, label, eta_mins, distance_km, zone_ids, coordinates)
values
  (
    'route-alpha',
    'Skyline Shield',
    27,
    9.1,
    array['zone-riverside', 'zone-techpark'],
    '[
      {"latitude":12.9716,"longitude":77.5946},
      {"latitude":12.9682,"longitude":77.6013},
      {"latitude":12.9564,"longitude":77.6164},
      {"latitude":12.9352,"longitude":77.6245}
    ]'::jsonb
  ),
  (
    'route-beta',
    'Rapid Vector',
    22,
    8.2,
    array['zone-downtown', 'zone-techpark'],
    '[
      {"latitude":12.9716,"longitude":77.5946},
      {"latitude":12.9719,"longitude":77.6089},
      {"latitude":12.9592,"longitude":77.6217},
      {"latitude":12.9352,"longitude":77.6245}
    ]'::jsonb
  ),
  (
    'route-gamma',
    'Harbor Arc',
    30,
    10.4,
    array['zone-market', 'zone-riverside'],
    '[
      {"latitude":12.9716,"longitude":77.5946},
      {"latitude":12.9662,"longitude":77.5921},
      {"latitude":12.9495,"longitude":77.6035},
      {"latitude":12.9352,"longitude":77.6245}
    ]'::jsonb
  )
on conflict (id) do update
set
  label = excluded.label,
  eta_mins = excluded.eta_mins,
  distance_km = excluded.distance_km,
  zone_ids = excluded.zone_ids,
  coordinates = excluded.coordinates,
  updated_at = now();

insert into public.nfc_tags (tag_payload, zone_id)
values
  ('zone-downtown', 'zone-downtown'),
  ('zone-riverside', 'zone-riverside'),
  ('zone-techpark', 'zone-techpark'),
  ('zone-market', 'zone-market')
on conflict (tag_payload) do update
set zone_id = excluded.zone_id;
