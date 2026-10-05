import type { ExperienceLevel, GoalType } from "@/types/profile"

export const WEEKLY_INCREASE_PCT: Record<ExperienceLevel, number> = {
  beginner: 0.05,
  intermediate: 0.1,
  advanced: 0.15,
}

export const SESSIONS_PER_WEEK: Record<ExperienceLevel, number> = {
  beginner: 3,
  intermediate: 4,
  advanced: 5,
}

// 0 = Monday ... 6 = Sunday
export const WEEKDAY_PATTERN: Record<ExperienceLevel, number[]> = {
  beginner: [1, 3, 5],
  intermediate: [0, 2, 4, 6],
  advanced: [0, 1, 3, 4, 6],
}

export type TrainingPlanRow = {
  id: string
  user_id: string
  created_at: string
  experience_level: ExperienceLevel
  goal_type: GoalType
  goal_distance_km: number
  race_date: string
  weekly_increase_pct: number
  sessions_per_week: number
  starting_weekly_km: number
  peak_weekly_km: number
  reached_goal: boolean
}

export type TrainingSessionRow = {
  id: string
  plan_id: string
  user_id: string
  week_number: number
  session_date: string
  distance_km: number
  completed_at: string | null
  tempo: string | null
  notes: string | null
}
