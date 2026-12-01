create or replace function public.replace_training_plan(
  p_user_id uuid,
  p_plan jsonb,
  p_sessions jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_plan training_plans;
  v_sessions jsonb;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  delete from public.training_plans
  where user_id = p_user_id;

  insert into public.training_plans (
    user_id,
    experience_level,
    goal_type,
    goal_distance_km,
    race_date,
    weekly_increase_pct,
    sessions_per_week,
    starting_weekly_km,
    peak_weekly_km,
    reached_goal
  )
  values (
    p_user_id,
    (p_plan ->> 'experience_level')::text,
    (p_plan ->> 'goal_type')::text,
    (p_plan ->> 'goal_distance_km')::numeric,
    (p_plan ->> 'race_date')::date,
    (p_plan ->> 'weekly_increase_pct')::numeric,
    (p_plan ->> 'sessions_per_week')::integer,
    (p_plan ->> 'starting_weekly_km')::numeric,
    (p_plan ->> 'peak_weekly_km')::numeric,
    (p_plan ->> 'reached_goal')::boolean
  )
  returning * into v_plan;

  insert into public.training_sessions (
    plan_id,
    user_id,
    week_number,
    session_date,
    distance_km
  )
  select
    v_plan.id,
    p_user_id,
    (session_row.value ->> 'week_number')::integer,
    (session_row.value ->> 'session_date')::date,
    (session_row.value ->> 'distance_km')::numeric
  from jsonb_array_elements(coalesce(p_sessions, '[]'::jsonb)) as session_row(value);

  select coalesce(jsonb_agg(row_to_json(s) order by s.session_date, s.week_number), '[]'::jsonb)
  into v_sessions
  from public.training_sessions s
  where s.plan_id = v_plan.id;

  return jsonb_build_object(
    'plan', row_to_json(v_plan),
    'sessions', v_sessions
  );
end;
$$;

revoke all on function public.replace_training_plan(uuid, jsonb, jsonb) from public;
grant execute on function public.replace_training_plan(uuid, jsonb, jsonb) to authenticated;
