-- Function to close expired sessions
-- This should be called periodically (e.g., via pg_cron or Edge Function)
create or replace function close_expired_sessions()
returns integer
language plpgsql
security definer
as $$
declare
  closed_count integer;
begin
  update truck_sessions
  set
    status = 'closed',
    closed_at = now()
  where
    status = 'live'
    and ends_at < now();

  get diagnostics closed_count = row_count;
  return closed_count;
end;
$$;

-- Function to expire old scheduled sessions that were never confirmed
-- (scheduled sessions older than 30 minutes past their start time)
create or replace function expire_stale_scheduled_sessions()
returns integer
language plpgsql
security definer
as $$
declare
  expired_count integer;
begin
  update truck_sessions
  set
    status = 'expired'
  where
    status = 'scheduled'
    and starts_at < (now() - interval '30 minutes');

  get diagnostics expired_count = row_count;
  return expired_count;
end;
$$;

-- Combined cleanup function
create or replace function cleanup_sessions()
returns json
language plpgsql
security definer
as $$
declare
  closed_count integer;
  expired_count integer;
begin
  select close_expired_sessions() into closed_count;
  select expire_stale_scheduled_sessions() into expired_count;

  return json_build_object(
    'closed', closed_count,
    'expired', expired_count
  );
end;
$$;

-- Grant execute permission to authenticated users (for manual cleanup)
-- The actual scheduled cleanup should use service role
grant execute on function close_expired_sessions to authenticated;
grant execute on function expire_stale_scheduled_sessions to authenticated;
grant execute on function cleanup_sessions to authenticated;
