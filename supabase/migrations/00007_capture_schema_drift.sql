-- Migration: Capture schema drift
--
-- Columns and tables were added through the Supabase dashboard and never
-- written down, so the repo could not rebuild the database. This migration
-- records what is actually in production as of 2026-08-11.
--
-- Everything here is idempotent: applying it to production is a no-op, and
-- applying it to a fresh project after 00001-00006 reproduces the real schema.
--
-- Drift captured:
--   profiles.email_verified
--   trucks.website_url        (replaced instagram_url, which was dropped)
--   trucks.menu_url, trucks.menu_image_url, trucks.verified, trucks.hidden
--   venues.verified, venues.hidden
--   truck_suggestions         (whole table)
--
-- It also closes two RLS holes found on truck_suggestions while reconciling.

-- ===========================================
-- PROFILES
-- ===========================================

alter table public.profiles
  add column if not exists email_verified boolean default false;

-- ===========================================
-- TRUCKS
-- ===========================================

-- instagram_url (00001) was replaced by a general website_url in production.
alter table public.trucks
  add column if not exists website_url text;

alter table public.trucks drop column if exists instagram_url;

alter table public.trucks
  add column if not exists menu_url text,
  add column if not exists menu_image_url text,
  add column if not exists verified boolean default false,
  add column if not exists hidden boolean default false;

comment on column public.trucks.verified is
  'Admin has confirmed this is a real, operating truck.';
comment on column public.trucks.hidden is
  'Soft delete. Hidden trucks are filtered out of the map client-side; see '
  'useTruckSessions.';

-- ===========================================
-- VENUES
-- ===========================================

alter table public.venues
  add column if not exists verified boolean default false,
  add column if not exists hidden boolean default false;

-- ===========================================
-- TRUCK SUGGESTIONS
-- ===========================================
-- Community submissions of trucks missing from the map, reviewed in /admin.

create table if not exists public.truck_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  truck_name text not null,
  social_handle text,
  website_url text,
  usual_location text,
  status text default 'pending' check (status in ('pending', 'approved', 'denied')),
  created_at timestamptz default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null
);

alter table public.truck_suggestions enable row level security;

create index if not exists idx_truck_suggestions_status
  on public.truck_suggestions (status);

-- --- RLS fixes -----------------------------------------------------------
--
-- Production had:
--   "Anyone can view suggestions"        select using (true)
--   "Users can update suggestions"       update using (true)
--
-- The update policy let any authenticated user edit any row, including
-- setting status = 'approved' on their own submission and bypassing admin
-- review entirely. The select policy exposed every submitter's user_id.
--
-- Admin review runs through the service role (see /admin/suggestions and
-- /api/admin/*), which bypasses RLS, so no policy is needed for it.

drop policy if exists "Anyone can view suggestions" on public.truck_suggestions;
drop policy if exists "Users can update suggestions" on public.truck_suggestions;
drop policy if exists "Users can insert their own suggestions" on public.truck_suggestions;
drop policy if exists "Users can read own suggestions" on public.truck_suggestions;

create policy "Users can insert their own suggestions"
  on public.truck_suggestions for insert
  with check (auth.uid() = user_id);

create policy "Users can read own suggestions"
  on public.truck_suggestions for select
  using (auth.uid() = user_id);

-- Deliberately no update or delete policy: only the service role may change
-- a suggestion's status.

-- ===========================================
-- TRUCKS SELECT POLICY
-- ===========================================
--
-- 00004 intended `is_active = true OR owner_id IS NULL` so that seeded,
-- unclaimed trucks are publicly readable, but production still has the
-- original `is_active = true`. Seeded trucks default to is_active = true so
-- they are visible either way; this restates 00004's intent so the two agree.

drop policy if exists "Anyone can read active trucks" on public.trucks;
create policy "Anyone can read active trucks"
  on public.trucks for select
  using (is_active = true or owner_id is null);

-- ===========================================
-- HARDEN SECURITY DEFINER FUNCTIONS
-- ===========================================
--
-- Flagged by Supabase's database linter. Every security definer function in
-- `public` is exposed through PostgREST as /rest/v1/rpc/<name>, so the trigger
-- functions were directly callable by anon and authenticated:
--
--   handle_new_user, increment_venue_appearance, update_truck_recommend_count
--
-- They are only ever meant to run from their triggers. Revoking execute does
-- not affect trigger firing, which runs as the definer regardless.
--
-- The cleanup functions are handled in 00006; anon is included there too.

revoke execute on function public.handle_new_user() from anon, authenticated;
revoke execute on function public.increment_venue_appearance() from anon, authenticated;
revoke execute on function public.update_truck_recommend_count() from anon, authenticated;

-- A mutable search_path on a security definer function lets a caller who can
-- set search_path shadow the tables it references. Pin it.
alter function public.handle_new_user() set search_path = public;
alter function public.increment_venue_appearance() set search_path = public;
alter function public.update_truck_recommend_count() set search_path = public;
alter function public.close_expired_sessions() set search_path = public;
alter function public.expire_stale_scheduled_sessions() set search_path = public;
alter function public.cleanup_sessions() set search_path = public;
