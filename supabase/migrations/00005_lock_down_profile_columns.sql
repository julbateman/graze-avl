-- Migration: Lock down privileged profile columns
--
-- Problem
-- -------
-- The "Users can update own profile" policy (00001) is row-scoped but not
-- column-scoped:
--
--   using (auth.uid() = id) with check (auth.uid() = id)
--
-- Migration 00004 then added `is_admin` to the same table. Because Supabase
-- grants table-wide INSERT/UPDATE to `authenticated` by default, any signed-up
-- user could call the public REST endpoint with the (public) anon key and set
-- `is_admin = true` on their own row, unlocking /admin and every service-role
-- backed admin API. The same applies to `role`.
--
-- Fix
-- ---
-- Two independent layers:
--   1. Column-level privileges, enforced by Postgres itself.
--   2. A guard trigger, in case a future migration or dashboard action
--      re-grants table-wide privileges.
--
-- Note on ordering: revoking a *column* privilege does nothing while a
-- *table-wide* privilege is still held, so the table-wide grant must be
-- revoked first and the permitted columns granted back explicitly.

-- ===========================================
-- 1. COLUMN-LEVEL PRIVILEGES
-- ===========================================

revoke update on public.profiles from authenticated, anon;
revoke insert on public.profiles from authenticated, anon;

-- Users may only edit their own display name and avatar.
-- `role` is set by the handle_new_user trigger at signup and by
-- completeTruckClaim (service role); `is_admin` is service-role only.
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Signup still needs to insert a profile row (see the policy added in 00003).
-- `is_admin` is deliberately excluded and falls back to its default of false.
grant insert (id, role, display_name, avatar_url) on public.profiles to authenticated;

-- ===========================================
-- 2. GUARD TRIGGER (defense in depth)
-- ===========================================

create or replace function public.guard_privileged_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- service_role bypasses this guard; it is the only caller allowed to grant
  -- admin rights or change a role after signup.
  if current_user = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.is_admin is distinct from false then
      raise exception 'is_admin cannot be set directly'
        using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;

  if new.is_admin is distinct from old.is_admin then
    raise exception 'is_admin cannot be changed'
      using errcode = 'insufficient_privilege';
  end if;

  if new.role is distinct from old.role then
    raise exception 'role cannot be changed'
      using errcode = 'insufficient_privilege';
  end if;

  if new.id is distinct from old.id then
    raise exception 'id cannot be changed'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

create or replace trigger guard_profile_privileged_columns
  before insert or update on public.profiles
  for each row execute function public.guard_privileged_profile_columns();

-- ===========================================
-- 3. AUDIT EXISTING DATA
-- ===========================================

-- Surfaces any account that already granted itself admin before this fix.
-- Review the output; revoke anything unexpected with:
--   update profiles set is_admin = false where id = '<uuid>';
do $$
declare
  admin_count integer;
begin
  select count(*) into admin_count from public.profiles where is_admin;
  raise notice 'Accounts with is_admin = true: %', admin_count;
end;
$$;
