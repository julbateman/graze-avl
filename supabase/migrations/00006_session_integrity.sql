-- Migration: Session integrity fixes
--
-- 1. Make schedule-generated sessions idempotent (no duplicate rows on
--    concurrent cleanup runs).
-- 2. Stop inflating venues.appearance_count on every update to a live session.
-- 3. Remove the unnecessary execute grants on the cleanup functions.

-- ===========================================
-- 1. ONE SESSION PER SCHEDULE PER DAY
-- ===========================================
--
-- ensureScheduledSessionsForToday() deduplicates by reading existing sessions
-- and then inserting the difference. That is a read-then-write race: two
-- concurrent runs can both observe "no session yet" and both insert.
--
-- A unique index makes the insert safe, but the index expression has to be
-- IMMUTABLE and `starts_at at time zone 'America/New_York'` is only STABLE
-- (it depends on the timezone database). So the local date is materialised
-- into its own column by a trigger and the index is built on that.

alter table truck_sessions add column if not exists session_date date;

comment on column truck_sessions.session_date is
  'Local (America/New_York) calendar date of starts_at. Maintained by the '
  'set_session_date trigger; used for the one-session-per-schedule-per-day '
  'unique index.';

create or replace function public.set_session_date()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.session_date := (new.starts_at at time zone 'America/New_York')::date;
  return new;
end;
$$;

create or replace trigger set_session_date_trigger
  before insert or update of starts_at on truck_sessions
  for each row execute function public.set_session_date();

-- Backfill existing rows.
update truck_sessions
set session_date = (starts_at at time zone 'America/New_York')::date
where session_date is null;

alter table truck_sessions alter column session_date set not null;

-- De-duplicate before adding the constraint. Where a schedule produced more
-- than one session on the same day, keep the row that got furthest (a session
-- the owner actually went live on beats an untouched 'scheduled' row) and
-- delete the rest.
--
-- Deleting cascades to flags and nulls out recommendations.session_id, so only
-- rows with no dependent activity are removed; anything referenced is left in
-- place and reported below for manual review.
with ranked as (
  select
    id,
    row_number() over (
      partition by schedule_id, session_date
      order by
        case status
          when 'live' then 0
          when 'closed' then 1
          when 'scheduled' then 2
          else 3
        end,
        created_at,
        id
    ) as rn
  from truck_sessions
  where schedule_id is not null
)
delete from truck_sessions ts
using ranked
where ts.id = ranked.id
  and ranked.rn > 1
  and not exists (select 1 from flags f where f.session_id = ts.id)
  and not exists (select 1 from recommendations r where r.session_id = ts.id);

do $$
declare
  remaining integer;
begin
  select count(*) into remaining from (
    select 1
    from truck_sessions
    where schedule_id is not null
    group by schedule_id, session_date
    having count(*) > 1
  ) dupes;

  if remaining > 0 then
    raise exception
      'Still % duplicate (schedule_id, session_date) group(s) with attached '
      'flags or recommendations. Resolve these by hand before re-running.',
      remaining;
  end if;
end;
$$;

-- No WHERE clause: the index must be inferable by ON CONFLICT, which cannot
-- express a partial index predicate through PostgREST. Spontaneous sessions
-- have a null schedule_id and are unaffected, since Postgres treats nulls as
-- distinct in a unique index.
create unique index if not exists idx_truck_sessions_schedule_day
  on truck_sessions (schedule_id, session_date);

-- ===========================================
-- 2. FIX VENUE APPEARANCE COUNT INFLATION
-- ===========================================
--
-- The original trigger fired `after insert or update ... when (new.status =
-- 'live')`, so any update touching an already-live session — an owner editing
-- their note, the cleanup pass rewriting a row — incremented the venue's count
-- again. Split into two triggers so the update path only fires on an actual
-- transition into 'live'.

drop trigger if exists on_session_live on truck_sessions;

create or replace trigger on_session_live_insert
  after insert on truck_sessions
  for each row
  when (new.status = 'live')
  execute function public.increment_venue_appearance();

create or replace trigger on_session_live_update
  after update on truck_sessions
  for each row
  when (new.status = 'live' and old.status is distinct from 'live')
  execute function public.increment_venue_appearance();

-- ===========================================
-- 3. TIGHTEN CLEANUP FUNCTION GRANTS
-- ===========================================
--
-- These are security definer functions that mutate every truck's sessions.
-- They are called by the cron route using the service role, which does not
-- need an explicit grant. No reason for logged-in users to hold execute.

revoke execute on function public.close_expired_sessions() from authenticated, anon;
revoke execute on function public.expire_stale_scheduled_sessions() from authenticated, anon;
revoke execute on function public.cleanup_sessions() from authenticated, anon;
