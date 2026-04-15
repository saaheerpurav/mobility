-- Extensions
create extension if not exists "pgcrypto";

-- Enums
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('user', 'admin');
  end if;

  if not exists (select 1 from pg_type where typname = 'device_type') then
    create type public.device_type as enum ('mobile', 'web', 'nfc');
  end if;

  if not exists (select 1 from pg_type where typname = 'interaction_type') then
    create type public.interaction_type as enum ('nfc_scan', 'chatbot', 'app_action');
  end if;

  if not exists (select 1 from pg_type where typname = 'interaction_source') then
    create type public.interaction_source as enum ('mobile', 'web', 'whatsapp', 'nfc');
  end if;

  if not exists (select 1 from pg_type where typname = 'message_platform') then
    create type public.message_platform as enum ('whatsapp', 'app', 'web');
  end if;
end $$;

-- Updated at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Rate limiting table + function
create table if not exists public.api_rate_limits (
  key text primary key,
  count integer not null default 1,
  window_start timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.check_rate_limit(
  p_key text,
  p_max_requests integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  insert into public.api_rate_limits (key, count, window_start, updated_at)
  values (p_key, 1, v_now, v_now)
  on conflict (key)
  do update
  set
    count = case
      when public.api_rate_limits.window_start < v_now - make_interval(secs => p_window_seconds) then 1
      else public.api_rate_limits.count + 1
    end,
    window_start = case
      when public.api_rate_limits.window_start < v_now - make_interval(secs => p_window_seconds) then v_now
      else public.api_rate_limits.window_start
    end,
    updated_at = v_now;

  return (
    select count <= p_max_requests
    from public.api_rate_limits
    where key = p_key
  );
end;
$$;

-- Core tables
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  email text unique check (email is null or position('@' in email) > 1),
  phone text unique,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  avatar_url text,
  bio text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  device_type public.device_type not null,
  last_active timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nfc_tags (
  id uuid primary key default gen_random_uuid(),
  tag_uid text not null unique,
  linked_user_id uuid references public.users(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  type public.interaction_type not null,
  source public.interaction_source not null,
  data jsonb not null default '{}'::jsonb,
  "timestamp" timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  platform public.message_platform not null,
  message text not null,
  response text,
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_users_role on public.users(role);
create index if not exists idx_profiles_user_id on public.profiles(user_id);
create index if not exists idx_devices_user_id on public.devices(user_id);
create index if not exists idx_devices_last_active on public.devices(last_active desc);
create index if not exists idx_nfc_tags_tag_uid on public.nfc_tags(tag_uid);
create index if not exists idx_nfc_tags_linked_user_id on public.nfc_tags(linked_user_id);
create index if not exists idx_interactions_user_time on public.interactions(user_id, "timestamp" desc);
create index if not exists idx_interactions_type_source_time on public.interactions(type, source, "timestamp" desc);
create index if not exists idx_messages_user_platform_time on public.messages(user_id, platform, created_at desc);
create index if not exists idx_notifications_user_read_time on public.notifications(user_id, read, created_at desc);
create index if not exists idx_api_rate_limits_updated_at on public.api_rate_limits(updated_at desc);

-- Triggers
drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_devices_updated_at on public.devices;
create trigger trg_devices_updated_at
before update on public.devices
for each row execute function public.set_updated_at();

drop trigger if exists trg_nfc_tags_updated_at on public.nfc_tags;
create trigger trg_nfc_tags_updated_at
before update on public.nfc_tags
for each row execute function public.set_updated_at();

drop trigger if exists trg_api_rate_limits_updated_at on public.api_rate_limits;
create trigger trg_api_rate_limits_updated_at
before update on public.api_rate_limits
for each row execute function public.set_updated_at();

-- Role helper functions (SECURITY DEFINER for RLS checks)
create or replace function public.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.users where id = auth.uid()), 'user'::public.app_role);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role() = 'admin'::public.app_role;
$$;

-- RLS
alter table public.users enable row level security;
alter table public.profiles enable row level security;
alter table public.devices enable row level security;
alter table public.nfc_tags enable row level security;
alter table public.interactions enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.api_rate_limits enable row level security;

-- Users policies
drop policy if exists users_select_own_or_admin on public.users;
create policy users_select_own_or_admin on public.users
for select using (id = auth.uid() or public.is_admin());

drop policy if exists users_insert_self_or_admin on public.users;
create policy users_insert_self_or_admin on public.users
for insert with check (id = auth.uid() or public.is_admin());

drop policy if exists users_update_own_or_admin on public.users;
create policy users_update_own_or_admin on public.users
for update using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists users_delete_admin_only on public.users;
create policy users_delete_admin_only on public.users
for delete using (public.is_admin());

-- Profiles policies
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists profiles_insert_own_or_admin on public.profiles;
create policy profiles_insert_own_or_admin on public.profiles
for insert with check (user_id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
for update using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists profiles_delete_admin_only on public.profiles;
create policy profiles_delete_admin_only on public.profiles
for delete using (public.is_admin());

-- Devices policies
drop policy if exists devices_select_own_or_admin on public.devices;
create policy devices_select_own_or_admin on public.devices
for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists devices_insert_own_or_admin on public.devices;
create policy devices_insert_own_or_admin on public.devices
for insert with check (user_id = auth.uid() or public.is_admin());

drop policy if exists devices_update_own_or_admin on public.devices;
create policy devices_update_own_or_admin on public.devices
for update using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists devices_delete_own_or_admin on public.devices;
create policy devices_delete_own_or_admin on public.devices
for delete using (user_id = auth.uid() or public.is_admin());

-- NFC tags policies
drop policy if exists nfc_tags_select_linked_or_admin on public.nfc_tags;
create policy nfc_tags_select_linked_or_admin on public.nfc_tags
for select using (linked_user_id = auth.uid() or public.is_admin());

drop policy if exists nfc_tags_insert_admin_only on public.nfc_tags;
create policy nfc_tags_insert_admin_only on public.nfc_tags
for insert with check (public.is_admin());

drop policy if exists nfc_tags_update_admin_only on public.nfc_tags;
create policy nfc_tags_update_admin_only on public.nfc_tags
for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists nfc_tags_delete_admin_only on public.nfc_tags;
create policy nfc_tags_delete_admin_only on public.nfc_tags
for delete using (public.is_admin());

-- Interactions policies
drop policy if exists interactions_select_own_or_admin on public.interactions;
create policy interactions_select_own_or_admin on public.interactions
for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists interactions_insert_own_or_admin on public.interactions;
create policy interactions_insert_own_or_admin on public.interactions
for insert with check (user_id = auth.uid() or public.is_admin());

drop policy if exists interactions_update_admin_only on public.interactions;
create policy interactions_update_admin_only on public.interactions
for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists interactions_delete_admin_only on public.interactions;
create policy interactions_delete_admin_only on public.interactions
for delete using (public.is_admin());

-- Messages policies
drop policy if exists messages_select_own_or_admin on public.messages;
create policy messages_select_own_or_admin on public.messages
for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists messages_insert_own_or_admin on public.messages;
create policy messages_insert_own_or_admin on public.messages
for insert with check (user_id = auth.uid() or public.is_admin());

drop policy if exists messages_update_own_or_admin on public.messages;
create policy messages_update_own_or_admin on public.messages
for update using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists messages_delete_admin_only on public.messages;
create policy messages_delete_admin_only on public.messages
for delete using (public.is_admin());

-- Notifications policies
drop policy if exists notifications_select_own_or_admin on public.notifications;
create policy notifications_select_own_or_admin on public.notifications
for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_insert_admin_only on public.notifications;
create policy notifications_insert_admin_only on public.notifications
for insert with check (public.is_admin());

drop policy if exists notifications_update_own_or_admin on public.notifications;
create policy notifications_update_own_or_admin on public.notifications
for update using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_delete_admin_only on public.notifications;
create policy notifications_delete_admin_only on public.notifications
for delete using (public.is_admin());

-- API rate limit table policies (admin-only visibility)
drop policy if exists api_rate_limits_admin_only_all on public.api_rate_limits;
create policy api_rate_limits_admin_only_all on public.api_rate_limits
for all using (public.is_admin()) with check (public.is_admin());

-- Realtime publication
alter table public.notifications replica identity full;
alter table public.messages replica identity full;
alter table public.interactions replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'interactions'
  ) then
    alter publication supabase_realtime add table public.interactions;
  end if;
end $$;

-- Storage buckets
insert into storage.buckets (id, name, public)
values
  ('images', 'images', true),
  ('documents', 'documents', false),
  ('logs', 'logs', false)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists images_public_read on storage.objects;
create policy images_public_read on storage.objects
for select using (bucket_id = 'images');

drop policy if exists images_owner_write_or_admin on storage.objects;
create policy images_owner_write_or_admin on storage.objects
for insert with check (
  bucket_id = 'images' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists images_owner_update_or_admin on storage.objects;
create policy images_owner_update_or_admin on storage.objects
for update using (
  bucket_id = 'images' and (auth.uid()::text = owner::text or public.is_admin())
) with check (
  bucket_id = 'images' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists images_owner_delete_or_admin on storage.objects;
create policy images_owner_delete_or_admin on storage.objects
for delete using (
  bucket_id = 'images' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists documents_owner_or_admin_read on storage.objects;
create policy documents_owner_or_admin_read on storage.objects
for select using (
  bucket_id = 'documents' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists documents_owner_or_admin_write on storage.objects;
create policy documents_owner_or_admin_write on storage.objects
for insert with check (
  bucket_id = 'documents' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists documents_owner_or_admin_update on storage.objects;
create policy documents_owner_or_admin_update on storage.objects
for update using (
  bucket_id = 'documents' and (auth.uid()::text = owner::text or public.is_admin())
) with check (
  bucket_id = 'documents' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists documents_owner_or_admin_delete on storage.objects;
create policy documents_owner_or_admin_delete on storage.objects
for delete using (
  bucket_id = 'documents' and (auth.uid()::text = owner::text or public.is_admin())
);

drop policy if exists logs_admin_read on storage.objects;
create policy logs_admin_read on storage.objects
for select using (bucket_id = 'logs' and public.is_admin());

drop policy if exists logs_admin_write on storage.objects;
create policy logs_admin_write on storage.objects
for insert with check (bucket_id = 'logs' and public.is_admin());

drop policy if exists logs_admin_update on storage.objects;
create policy logs_admin_update on storage.objects
for update using (bucket_id = 'logs' and public.is_admin())
with check (bucket_id = 'logs' and public.is_admin());

drop policy if exists logs_admin_delete on storage.objects;
create policy logs_admin_delete on storage.objects
for delete using (bucket_id = 'logs' and public.is_admin());

-- Analytics view
create or replace view public.analytics_daily as
select
  date_trunc('day', i."timestamp") as day,
  count(*) as total_interactions,
  count(*) filter (where i.type = 'nfc_scan') as nfc_scans,
  count(*) filter (where i.type = 'chatbot') as chatbot_interactions,
  count(distinct i.user_id) as active_users
from public.interactions i
group by 1
order by 1 desc;

