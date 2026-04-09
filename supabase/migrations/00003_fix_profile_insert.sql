-- Fix: Allow profile creation during signup
-- The trigger runs as security definer, but we also need a policy
-- to allow users to insert their own profile row

-- Allow users to insert their own profile (for signup flow)
create policy "Users can insert own profile"
  on profiles for insert
  with check (auth.uid() = id);

-- Also allow service role / trigger to create profiles
-- by granting insert to authenticated (trigger uses security definer)
