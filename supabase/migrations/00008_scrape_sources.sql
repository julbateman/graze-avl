-- Migration: Scraped schedule sources
--
-- Venues that publish their own food truck schedules are scraped on a cron and
-- turned into truck_schedules rows. Two rules shape this design:
--
--   1. Scraped data is weaker evidence than an owner's own input, so every row
--      carries its provenance and the map can show it as unconfirmed.
--   2. Nothing scraped ever marks a truck 'live'. It creates 'scheduled'
--      sessions at most, which only the owner can promote (see 00006 and
--      ensure-scheduled-sessions.ts).
--
-- The intent is seeding: a scraped schedule gives a truck a reason to claim
-- their profile and take the schedule over.

-- ===========================================
-- SOURCES
-- ===========================================

create table if not exists public.scrape_sources (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,               -- stable id used by the parser registry
  name text not null,
  venue_id uuid references public.venues(id) on delete cascade,
  url text not null,
  enabled boolean not null default true,
  last_run_at timestamptz,
  last_status text check (last_status in ('ok', 'error', 'no_data')),
  last_error text,
  last_slot_count integer,
  created_at timestamptz not null default now()
);

comment on table public.scrape_sources is
  'Venue websites that publish their own food truck schedules. One row per '
  'parser in src/lib/scrape/sources.';

alter table public.scrape_sources enable row level security;
-- No policies: admin UI and the cron both use the service role.

-- ===========================================
-- PROVENANCE ON SCHEDULES
-- ===========================================

alter table public.truck_schedules
  add column if not exists source text not null default 'owner',
  add column if not exists source_url text,
  add column if not exists scraped_at timestamptz,
  add column if not exists scrape_source_id uuid references public.scrape_sources(id) on delete cascade;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'truck_schedules_source_check'
  ) then
    alter table public.truck_schedules
      add constraint truck_schedules_source_check
      check (source in ('owner', 'admin', 'scraped'));
  end if;
end;
$$;

-- Makes re-scraping idempotent. Owner-entered rows have a null
-- scrape_source_id and are unaffected, since nulls are distinct in a
-- unique index.
create unique index if not exists idx_truck_schedules_scraped_slot
  on public.truck_schedules (scrape_source_id, truck_id, day_of_week, start_time);

-- ===========================================
-- PROVENANCE ON SESSIONS
-- ===========================================
--
-- Sessions generated from a scraped schedule are marked so the map can render
-- them as "reported by the venue" rather than implying the owner said so.

alter table public.truck_sessions
  add column if not exists source text not null default 'owner';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'truck_sessions_source_check'
  ) then
    alter table public.truck_sessions
      add constraint truck_sessions_source_check
      check (source in ('owner', 'admin', 'scraped'));
  end if;
end;
$$;

-- ===========================================
-- SEED: RIVER ARTS DISTRICT
-- ===========================================
--
-- Only Hi-Wire is enabled. It publishes a recurring weekly pattern as plain
-- HTML. The others are registered but disabled until each has a verified
-- parser: Wedge's /food-trucks returns an empty document (client-rendered),
-- and New Belgium's location page is JavaScript-heavy.

insert into public.scrape_sources (key, name, url, venue_id, enabled)
select
  v.key, v.name, v.url,
  (select id from public.venues where name = v.venue_name limit 1),
  v.enabled
from (values
  ('hi-wire-rad', 'Hi-Wire Brewing RAD Beer Garden',
   'https://hiwirebrewing.com/rad-beer-garden-asheville/',
   'Hi-Wire Brewing RAD Beer Garden', true),
  ('wedge-foundy', 'Wedge Brewing Company (Foundy St)',
   'https://wedgebrewing.com/food-trucks/',
   'Wedge Brewing Company', false),
  ('wedge-studios', 'Wedge at Wedge Studios',
   'https://wedgebrewing.com/food-trucks/',
   'Wedge at Wedge Studios', false),
  ('new-belgium-avl', 'New Belgium Brewing',
   'https://www.newbelgium.com/visit/asheville/',
   'New Belgium Brewing', false),
  ('rad-brewing', 'RAD Brewery',
   'https://radbrewing.com/', 'RAD Brewery', false)
) as v(key, name, url, venue_name, enabled)
on conflict (key) do nothing;
