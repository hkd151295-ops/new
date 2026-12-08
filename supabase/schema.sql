-- ============================================================================
-- Wedding Invitation Clone - Supabase Free Tier Schema & RLS Policies
-- Paste and run this entire script in Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Enable UUID extension
create extension if not exists "pgcrypto";

-- 2. Wishes (Lời chúc)
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(trim(sender_name)) between 1 and 60),
  content text not null check (char_length(trim(content)) between 1 and 500),
  created_at timestamptz not null default now()
);

-- 3. RSVPs (Xác nhận tham dự)
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (char_length(trim(guest_name)) between 1 and 80),
  attending boolean not null default true,
  guest_count integer not null default 1 check (guest_count >= 0 and guest_count <= 20),
  created_at timestamptz not null default now()
);

-- 4. Sent Gifts (Quà mừng)
create table if not exists public.sent_gifts (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(trim(sender_name)) between 1 and 60),
  gift_id text not null,
  gift_title text not null,
  price integer not null default 0,
  thumb_url text not null,
  created_at timestamptz not null default now()
);

-- 5. Page Stats (Views & Likes)
create table if not exists public.page_stats (
  id text primary key default 'main',
  views_count integer not null default 0,
  likes_count integer not null default 4,
  updated_at timestamptz not null default now()
);

insert into public.page_stats (id, views_count, likes_count)
values ('main', 1, 4)
on conflict (id) do nothing;

-- 6. Site Config (Allows live customization via /admin.html)
create table if not exists public.site_config (
  id text primary key default 'main',
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_config (id, config)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

-- 7. Private Admin Secrets (NOT readable by public/anon!)
create table if not exists public.app_secrets (
  id text primary key default 'main',
  admin_passcode text not null default '123456'
);

insert into public.app_secrets (id, admin_passcode)
values ('main', '123456')
on conflict (id) do nothing;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.wishes enable row level security;
alter table public.rsvps enable row level security;
alter table public.sent_gifts enable row level security;
alter table public.page_stats enable row level security;
alter table public.site_config enable row level security;
alter table public.app_secrets enable row level security;

-- Wishes: everyone can read and insert
drop policy if exists "Public can read wishes" on public.wishes;
create policy "Public can read wishes"
  on public.wishes for select using (true);

drop policy if exists "Public can insert wishes" on public.wishes;
create policy "Public can insert wishes"
  on public.wishes for insert with check (true);

-- RSVPs: everyone can insert (reading is restricted to admin RPC)
drop policy if exists "Public can insert rsvps" on public.rsvps;
create policy "Public can insert rsvps"
  on public.rsvps for insert with check (true);

-- Sent gifts: everyone can read and insert
drop policy if exists "Public can read sent_gifts" on public.sent_gifts;
create policy "Public can read sent_gifts"
  on public.sent_gifts for select using (true);

drop policy if exists "Public can insert sent_gifts" on public.sent_gifts;
create policy "Public can insert sent_gifts"
  on public.sent_gifts for insert with check (true);

-- Page stats: everyone can read
drop policy if exists "Public can read page_stats" on public.page_stats;
create policy "Public can read page_stats"
  on public.page_stats for select using (true);

-- Site config: everyone can read
drop policy if exists "Public can read site_config" on public.site_config;
create policy "Public can read site_config"
  on public.site_config for select using (true);

-- app_secrets: NO public policies (only SECURITY DEFINER RPCs can verify passcode)

-- ============================================================================
-- RPC Functions (Public counters + Passcode-protected Admin operations)
-- ============================================================================

create or replace function public.increment_page_views()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_val integer;
begin
  update public.page_stats
  set views_count = views_count + 1, updated_at = now()
  where id = 'main'
  returning views_count into new_val;
  return coalesce(new_val, 0);
end;
$$;

create or replace function public.increment_page_likes()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_val integer;
begin
  update public.page_stats
  set likes_count = likes_count + 1, updated_at = now()
  where id = 'main'
  returning likes_count into new_val;
  return coalesce(new_val, 0);
end;
$$;

create or replace function public.admin_verify(passcode text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  expected text;
begin
  select admin_passcode into expected from public.app_secrets where id = 'main';
  return expected is not null and passcode = expected;
end;
$$;

create or replace function public.admin_get_rsvps(passcode text)
returns setof public.rsvps
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.admin_verify(passcode) then
    raise exception 'Invalid admin passcode';
  end if;
  return query select * from public.rsvps order by created_at desc;
end;
$$;

create or replace function public.admin_delete_wish(passcode text, wish_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.admin_verify(passcode) then
    raise exception 'Invalid admin passcode';
  end if;
  delete from public.wishes where id = wish_id;
end;
$$;

create or replace function public.admin_delete_rsvp(passcode text, rsvp_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.admin_verify(passcode) then
    raise exception 'Invalid admin passcode';
  end if;
  delete from public.rsvps where id = rsvp_id;
end;
$$;

create or replace function public.admin_save_config(passcode text, new_config jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.admin_verify(passcode) then
    raise exception 'Invalid admin passcode';
  end if;
  insert into public.site_config (id, config, updated_at)
  values ('main', new_config, now())
  on conflict (id) do update
    set config = excluded.config,
        updated_at = now();
end;
$$;

create or replace function public.admin_change_passcode(old_passcode text, new_passcode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.admin_verify(old_passcode) then
    raise exception 'Invalid current passcode';
  end if;
  if char_length(trim(new_passcode)) < 4 then
    raise exception 'New passcode must be at least 4 characters';
  end if;
  update public.app_secrets set admin_passcode = trim(new_passcode) where id = 'main';
end;
$$;

-- Seed the 3 initial wishes from the original page (optional, safe to re-run)
insert into public.wishes (sender_name, content, created_at)
select v.sender_name, v.content, v.created_at
from (values
  ('Khiển', 'Chúc mừng hai đứa, sang năm khoẻ thêm đứa nữa nha ! ^^', '2026-12-01T11:28:31.901Z'::timestamptz),
  ('Trung Giang', 'Chúc mừng hạnh phúc 228386', '2026-12-05T07:09:58.624Z'::timestamptz),
  ('Bắc', 'Bao giờ mới đến lượt anh đây hic hic hic <3', '2026-12-05T07:10:51.110Z'::timestamptz)
) as v(sender_name, content, created_at)
where not exists (select 1 from public.wishes limit 1);

-- ============================================================================
-- Storage Bucket for Custom Photo Uploads (Optional)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('wedding-media', 'wedding-media', true)
on conflict (id) do nothing;

drop policy if exists "Public can view wedding media" on storage.objects;
create policy "Public can view wedding media"
  on storage.objects for select
  using (bucket_id = 'wedding-media');

drop policy if exists "Public can upload wedding media" on storage.objects;
create policy "Public can upload wedding media"
  on storage.objects for insert
  with check (bucket_id = 'wedding-media');

-- ============================================================================
-- Explicit Grants for Supabase Anon / Authenticated Roles
-- ============================================================================
grant select, insert on public.wishes to anon, authenticated;
grant insert on public.rsvps to anon, authenticated;
grant select, insert on public.sent_gifts to anon, authenticated;
grant select on public.page_stats to anon, authenticated;
grant select on public.site_config to anon, authenticated;

revoke all on public.app_secrets from anon, authenticated;

grant execute on function public.increment_page_views() to anon, authenticated;
grant execute on function public.increment_page_likes() to anon, authenticated;
grant execute on function public.admin_verify(text) to anon, authenticated;
grant execute on function public.admin_get_rsvps(text) to anon, authenticated;
grant execute on function public.admin_delete_wish(text, uuid) to anon, authenticated;
grant execute on function public.admin_delete_rsvp(text, uuid) to anon, authenticated;
grant execute on function public.admin_save_config(text, jsonb) to anon, authenticated;
grant execute on function public.admin_change_passcode(text, text) to anon, authenticated;
