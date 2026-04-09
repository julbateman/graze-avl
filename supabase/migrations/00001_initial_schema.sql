-- Graze AVL Initial Schema
-- This migration creates all core tables, indexes, and RLS policies

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- ===========================================
-- ENUMS
-- ===========================================

create type user_role as enum ('truck_owner', 'customer', 'venue');
create type venue_category as enum ('brewery', 'park', 'parking_lot', 'event_space', 'other');
create type session_status as enum ('scheduled', 'live', 'closed', 'expired');
create type sentiment as enum ('recommend', 'not_recommend');

-- ===========================================
-- TABLES
-- ===========================================

-- Profiles: Extends Supabase auth.users
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null,
  display_name text,
  avatar_url text,
  created_at timestamptz default now() not null
);

-- Trucks: One row per food truck
create table trucks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  description text,
  cuisine_type text,
  photo_url text,
  instagram_url text,
  is_active boolean default true not null,
  recommend_count int default 0 not null,
  created_at timestamptz default now() not null
);

-- Venues: Named location records
create table venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  lat numeric,
  lng numeric,
  category venue_category,
  created_by uuid references profiles(id) on delete set null,
  claimed_by uuid references profiles(id) on delete set null,
  appearance_count int default 0 not null,
  last_active_at timestamptz,
  created_at timestamptz default now() not null
);

-- Truck Schedules: Recurring weekly slots
create table truck_schedules (
  id uuid primary key default gen_random_uuid(),
  truck_id uuid not null references trucks(id) on delete cascade,
  venue_id uuid references venues(id) on delete set null,
  day_of_week int not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);

-- Truck Sessions: Live appearances (real-time watched table)
create table truck_sessions (
  id uuid primary key default gen_random_uuid(),
  truck_id uuid not null references trucks(id) on delete cascade,
  venue_id uuid references venues(id) on delete set null,
  schedule_id uuid references truck_schedules(id) on delete set null,
  status session_status not null,
  note text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  went_live_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz default now() not null
);

-- Follows: Customer follows a truck
create table follows (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  truck_id uuid not null references trucks(id) on delete cascade,
  created_at timestamptz default now() not null,
  unique (customer_id, truck_id)
);

-- Recommendations: Customer recommends a truck
create table recommendations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  truck_id uuid not null references trucks(id) on delete cascade,
  session_id uuid references truck_sessions(id) on delete set null,
  sentiment sentiment not null,
  created_at timestamptz default now() not null,
  unique (customer_id, session_id)
);

-- Flags: Quiet customer flags (admin-only visibility)
create table flags (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  session_id uuid not null references truck_sessions(id) on delete cascade,
  created_at timestamptz default now() not null,
  unique (customer_id, session_id)
);

-- Push Subscriptions: Web Push API subscriptions
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  subscription jsonb not null,
  created_at timestamptz default now() not null
);

-- Notification Preferences: Per-customer settings
create table notification_preferences (
  customer_id uuid primary key references profiles(id) on delete cascade,
  morning_digest boolean default true not null,
  morning_digest_time text default '08:00' not null,
  realtime_push boolean default true not null,
  updated_at timestamptz default now() not null
);

-- ===========================================
-- INDEXES
-- ===========================================

-- Fast map queries: all live/scheduled sessions right now
create index idx_truck_sessions_status_time on truck_sessions (status, starts_at, ends_at);

-- Fast follow lookups for notification fan-out
create index idx_follows_truck_id on follows (truck_id);
create index idx_follows_customer_id on follows (customer_id);

-- Fast recommendation count updates
create index idx_recommendations_truck_sentiment on recommendations (truck_id, sentiment);

-- Real-time: sessions by truck
create index idx_truck_sessions_truck_status on truck_sessions (truck_id, status);

-- Venue lookups
create index idx_venues_location on venues (lat, lng) where lat is not null and lng is not null;

-- Owner lookups
create index idx_trucks_owner_id on trucks (owner_id);

-- ===========================================
-- ROW LEVEL SECURITY
-- ===========================================

-- Enable RLS on all tables
alter table profiles enable row level security;
alter table trucks enable row level security;
alter table venues enable row level security;
alter table truck_schedules enable row level security;
alter table truck_sessions enable row level security;
alter table follows enable row level security;
alter table recommendations enable row level security;
alter table flags enable row level security;
alter table push_subscriptions enable row level security;
alter table notification_preferences enable row level security;

-- ===========================================
-- PROFILES POLICIES
-- ===========================================

-- Users can read their own profile
create policy "Users can read own profile"
  on profiles for select
  using (auth.uid() = id);

-- Users can update their own profile
create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ===========================================
-- TRUCKS POLICIES
-- ===========================================

-- Anyone can read active trucks
create policy "Anyone can read active trucks"
  on trucks for select
  using (is_active = true);

-- Truck owners can read all their own trucks
create policy "Owners can read own trucks"
  on trucks for select
  using (owner_id = auth.uid());

-- Truck owners can create trucks
create policy "Owners can create trucks"
  on trucks for insert
  with check (
    owner_id = auth.uid() and
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'truck_owner'
    )
  );

-- Truck owners can update their own trucks
create policy "Owners can update own trucks"
  on trucks for update
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Truck owners can delete their own trucks
create policy "Owners can delete own trucks"
  on trucks for delete
  using (owner_id = auth.uid());

-- ===========================================
-- VENUES POLICIES
-- ===========================================

-- Anyone can read venues
create policy "Anyone can read venues"
  on venues for select
  using (true);

-- Truck owners can create venues
create policy "Truck owners can create venues"
  on venues for insert
  with check (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'truck_owner'
    )
  );

-- Truck owners can update venues (for tagging purposes)
create policy "Truck owners can update venues"
  on venues for update
  using (
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'truck_owner'
    )
  );

-- ===========================================
-- TRUCK_SCHEDULES POLICIES
-- ===========================================

-- Anyone can read active schedules
create policy "Anyone can read active schedules"
  on truck_schedules for select
  using (is_active = true);

-- Owners can read their truck schedules
create policy "Owners can read own truck schedules"
  on truck_schedules for select
  using (
    exists (
      select 1 from trucks
      where trucks.id = truck_schedules.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- Owners can create schedules for their trucks
create policy "Owners can create schedules"
  on truck_schedules for insert
  with check (
    exists (
      select 1 from trucks
      where trucks.id = truck_schedules.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- Owners can update their truck schedules
create policy "Owners can update own schedules"
  on truck_schedules for update
  using (
    exists (
      select 1 from trucks
      where trucks.id = truck_schedules.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- Owners can delete their truck schedules
create policy "Owners can delete own schedules"
  on truck_schedules for delete
  using (
    exists (
      select 1 from trucks
      where trucks.id = truck_schedules.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- ===========================================
-- TRUCK_SESSIONS POLICIES
-- ===========================================

-- Anyone can read live and scheduled sessions
create policy "Anyone can read live/scheduled sessions"
  on truck_sessions for select
  using (status in ('live', 'scheduled', 'closed'));

-- Owners can read all sessions for their trucks
create policy "Owners can read own truck sessions"
  on truck_sessions for select
  using (
    exists (
      select 1 from trucks
      where trucks.id = truck_sessions.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- Owners can create sessions for their trucks
create policy "Owners can create sessions"
  on truck_sessions for insert
  with check (
    exists (
      select 1 from trucks
      where trucks.id = truck_sessions.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- Owners can update their truck sessions
create policy "Owners can update own sessions"
  on truck_sessions for update
  using (
    exists (
      select 1 from trucks
      where trucks.id = truck_sessions.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- ===========================================
-- FOLLOWS POLICIES
-- ===========================================

-- Customers can read their own follows
create policy "Customers can read own follows"
  on follows for select
  using (customer_id = auth.uid());

-- Customers can create follows
create policy "Customers can create follows"
  on follows for insert
  with check (
    customer_id = auth.uid() and
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'customer'
    )
  );

-- Customers can delete their own follows
create policy "Customers can delete own follows"
  on follows for delete
  using (customer_id = auth.uid());

-- ===========================================
-- RECOMMENDATIONS POLICIES
-- ===========================================

-- Customers can read their own recommendations
create policy "Customers can read own recommendations"
  on recommendations for select
  using (customer_id = auth.uid());

-- Truck owners can read recommendation counts for their trucks
create policy "Owners can read truck recommendations"
  on recommendations for select
  using (
    exists (
      select 1 from trucks
      where trucks.id = recommendations.truck_id
      and trucks.owner_id = auth.uid()
    )
  );

-- Customers can create recommendations
create policy "Customers can create recommendations"
  on recommendations for insert
  with check (
    customer_id = auth.uid() and
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'customer'
    )
  );

-- ===========================================
-- FLAGS POLICIES (Admin-only read, customers can create)
-- ===========================================

-- Customers can create flags
create policy "Customers can create flags"
  on flags for insert
  with check (
    customer_id = auth.uid() and
    exists (
      select 1 from profiles
      where id = auth.uid() and role = 'customer'
    )
  );

-- No public read access - admin only via service role

-- ===========================================
-- PUSH_SUBSCRIPTIONS POLICIES
-- ===========================================

-- Customers can read their own subscriptions
create policy "Customers can read own subscriptions"
  on push_subscriptions for select
  using (customer_id = auth.uid());

-- Customers can create subscriptions
create policy "Customers can create subscriptions"
  on push_subscriptions for insert
  with check (customer_id = auth.uid());

-- Customers can delete their own subscriptions
create policy "Customers can delete own subscriptions"
  on push_subscriptions for delete
  using (customer_id = auth.uid());

-- ===========================================
-- NOTIFICATION_PREFERENCES POLICIES
-- ===========================================

-- Customers can read their own preferences
create policy "Customers can read own preferences"
  on notification_preferences for select
  using (customer_id = auth.uid());

-- Customers can upsert their own preferences
create policy "Customers can create own preferences"
  on notification_preferences for insert
  with check (customer_id = auth.uid());

create policy "Customers can update own preferences"
  on notification_preferences for update
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

-- ===========================================
-- FUNCTIONS & TRIGGERS
-- ===========================================

-- Function to create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    coalesce(
      (new.raw_user_meta_data->>'role')::user_role,
      'customer'::user_role
    ),
    new.raw_user_meta_data->>'display_name'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to auto-create profile on auth.users insert
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Function to increment venue appearance count
create or replace function public.increment_venue_appearance()
returns trigger as $$
begin
  if new.venue_id is not null and new.status = 'live' then
    update venues
    set
      appearance_count = appearance_count + 1,
      last_active_at = now()
    where id = new.venue_id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to increment venue appearance when session goes live
create or replace trigger on_session_live
  after insert or update on truck_sessions
  for each row
  when (new.status = 'live')
  execute function public.increment_venue_appearance();

-- Function to update truck recommend count
create or replace function public.update_truck_recommend_count()
returns trigger as $$
begin
  if tg_op = 'INSERT' and new.sentiment = 'recommend' then
    update trucks
    set recommend_count = recommend_count + 1
    where id = new.truck_id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to update recommend count
create or replace trigger on_recommendation_created
  after insert on recommendations
  for each row execute function public.update_truck_recommend_count();

-- ===========================================
-- REAL-TIME PUBLICATION
-- ===========================================

-- Enable real-time for truck_sessions (the live map table)
alter publication supabase_realtime add table truck_sessions;
