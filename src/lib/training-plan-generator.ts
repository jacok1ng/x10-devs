import type { ExperienceLevel } from "@/types/profile"
import {
  SESSIONS_PER_WEEK,
  WEEKDAY_PATTERN,
  WEEKLY_INCREASE_PCT,
} from "@/types/training-plan"

type GeneratePlanInput = {
  currentMileageKm: number
  experienceLevel: ExperienceLevel
  goalDistanceKm: number
  raceDate: string
  startDate: string
}

type GeneratedPlan = {
  weeks: number
  startingWeeklyKm: number
  peakWeeklyKm: number
  reachedGoal: boolean
  sessions: { weekNumber: number; date: string; distanceKm: number }[]
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000

function toUtcDay(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00.000Z`) / MILLISECONDS_PER_DAY)
}

function fromUtcDay(day: number): string {
  return new Date(day * MILLISECONDS_PER_DAY).toISOString().slice(0, 10)
}

export function generateTrainingPlan(input: GeneratePlanInput): GeneratedPlan {
  const startDay = toUtcDay(input.startDate)
  const raceDay = toUtcDay(input.raceDate)
  const weeks = Math.max(1, Math.floor((raceDay - startDay) / 7))
  const weeklyDistances = [input.currentMileageKm]
  const isMaintaining = input.currentMileageKm >= input.goalDistanceKm

  for (let week = 1; week < weeks; week += 1) {
    const previousWeek = weeklyDistances[week - 1]
    const growthStep = Math.max(
      previousWeek * WEEKLY_INCREASE_PCT[input.experienceLevel],
      1.0,
    )
    weeklyDistances.push(
      isMaintaining
        ? input.currentMileageKm
        : Math.min(input.goalDistanceKm, previousWeek + growthStep),
    )
  }

  const sessionsPerWeek = SESSIONS_PER_WEEK[input.experienceLevel]
  const weekdays = WEEKDAY_PATTERN[input.experienceLevel]
  const sessions: GeneratedPlan["sessions"] = []

  for (let weekIndex = 0; weekIndex < weeks; weekIndex += 1) {
    const weekStartDay = startDay + weekIndex * 7
    const distanceKm =
      Math.round((weeklyDistances[weekIndex] / sessionsPerWeek) * 10) / 10

    for (const weekday of weekdays) {
      const sessionDay = weekStartDay + weekday
      if (sessionDay >= raceDay) {
        continue
      }

      sessions.push({
        weekNumber: weekIndex + 1,
        date: fromUtcDay(sessionDay),
        distanceKm,
      })
    }
  }

  const peakWeeklyKm = weeklyDistances[weeks - 1]

  return {
    weeks,
    startingWeeklyKm: weeklyDistances[0],
    peakWeeklyKm,
    reachedGoal: isMaintaining || peakWeeklyKm >= input.goalDistanceKm,
    sessions,
  }
}