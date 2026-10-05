create table training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  experience_level text not null check (experience_level in ('beginner', 'intermediate', 'advanced')),
  goal_type text not null check (goal_type in ('5k', '10k', 'half_marathon', 'marathon', 'custom')),
  goal_distance_km numeric not null check (goal_distance_km > 0),
  race_date date not null,
  weekly_increase_pct numeric not null check (weekly_increase_pct > 0),
  sessions_per_week integer not null check (sessions_per_week > 0),
  starting_weekly_km numeric not null check (starting_weekly_km >= 0),
  peak_weekly_km numeric not null check (peak_weekly_km >= 0),
  reached_goal boolean not null
);

create table training_sessions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references training_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week_number integer not null check (week_number > 0),
  session_date date not null,
  distance_km numeric not null check (distance_km >= 0)
);

alter table training_plans enable row level security;
alter table training_sessions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_plans' and cmd = 'SELECT'
  ) then
    create policy "training_plans_select_own" on training_plans for select using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_plans' and cmd = 'INSERT'
  ) then
    create policy "training_plans_insert_own" on training_plans for insert with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_plans' and cmd = 'UPDATE'
  ) then
    create policy "training_plans_update_own" on training_plans for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_plans' and cmd = 'DELETE'
  ) then
    create policy "training_plans_delete_own" on training_plans for delete using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_sessions' and cmd = 'SELECT'
  ) then
    create policy "training_sessions_select_own" on training_sessions for select using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_sessions' and cmd = 'INSERT'
  ) then
    create policy "training_sessions_insert_own" on training_sessions for insert with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_sessions' and cmd = 'UPDATE'
  ) then
    create policy "training_sessions_update_own" on training_sessions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'training_sessions' and cmd = 'DELETE'
  ) then
    create policy "training_sessions_delete_own" on training_sessions for delete using (auth.uid() = user_id);
  end if;
end $$;