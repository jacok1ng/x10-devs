-- Add FR-001 profile fields (nullable, with validating CHECK constraints)
alter table profiles
  add column experience_level text
    check (experience_level is null or experience_level in ('beginner', 'intermediate', 'advanced')),
  add column current_mileage_km numeric
    check (current_mileage_km is null or (current_mileage_km >= 0 and current_mileage_km <= 300)),
  add column goal_type text
    check (goal_type is null or goal_type in ('5k', '10k', 'half_marathon', 'marathon', 'custom')),
  add column goal_distance_km numeric
    check (goal_distance_km is null or goal_distance_km > 0),
  add column race_date date
    check (race_date is null or race_date >= current_date + interval '7 days');

-- Only add the insert policy if one doesn't already exist on profiles.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and cmd = 'INSERT'
  ) then
    create policy "profiles_insert_own" on profiles for insert with check (auth.uid() = id);
  end if;
end $$;
