import { generateTrainingPlan } from "@/lib/training-plan-generator"
import type { ExperienceLevel } from "@/types/profile"
import {
  SESSIONS_PER_WEEK,
  WEEKDAY_PATTERN,
  WEEKLY_INCREASE_PCT,
} from "@/types/training-plan"
import { describe, expect, it } from "vitest"

const START_DATE = "2026-01-05"
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000

function dateAfterDays(days: number): string {
  return new Date(
    Date.parse(`${START_DATE}T00:00:00.000Z`) + days * MILLISECONDS_PER_DAY,
  )
    .toISOString()
    .slice(0, 10)
}

function weeklySessionTotals(
  sessions: { weekNumber: number; distanceKm: number }[],
): number[] {
  const totals: number[] = []
  for (const session of sessions) {
    totals[session.weekNumber - 1] =
      (totals[session.weekNumber - 1] ?? 0) + session.distanceKm
  }
  return totals
}

function planForLevel(experienceLevel: ExperienceLevel) {
  return generateTrainingPlan({
    currentMileageKm: 20,
    experienceLevel,
    goalDistanceKm: experienceLevel === "beginner" ? 25 : 30,
    raceDate: dateAfterDays(16 * 7 + 6),
    startDate: START_DATE,
  })
}

describe("generateTrainingPlan", () => {
  it("grows a beginner plan by about 5% per week and caps at the goal", () => {
    const plan = planForLevel("beginner")
    const totals = weeklySessionTotals(plan.sessions)

    expect(plan.reachedGoal).toBe(true)
    expect(plan.peakWeeklyKm).toBe(25)
    expect(totals[0]).toBeCloseTo(20, 0)
    expect(totals[1]).toBeCloseTo(21, 0)
    expect(totals[2]).toBeCloseTo(22.05, 0)
    expect(totals.every((distance) => distance <= 25.2)).toBe(true)
  })

  it.each([
    ["intermediate", 22, 24.2],
    ["advanced", 23, 26.45],
  ] as const)(
    "reaches the goal for %s progression",
    (level, secondWeek, thirdWeek) => {
      const plan = planForLevel(level)
      const totals = weeklySessionTotals(plan.sessions)

      expect(plan.reachedGoal).toBe(true)
      expect(plan.peakWeeklyKm).toBe(30)
      expect(totals[0]).toBeCloseTo(20, 0)
      expect(totals[1]).toBeCloseTo(secondWeek, 0)
      expect(totals[2]).toBeCloseTo(thirdWeek, 0)
    },
  )

  it("reports a shortfall without exceeding the safe weekly growth", () => {
    const plan = generateTrainingPlan({
      currentMileageKm: 20,
      experienceLevel: "beginner",
      goalDistanceKm: 100,
      raceDate: dateAfterDays(14),
      startDate: START_DATE,
    })

    expect(plan.weeks).toBe(2)
    expect(plan.reachedGoal).toBe(false)
    expect(plan.peakWeeklyKm).toBe(21)
    expect(plan.peakWeeklyKm).toBeLessThanOrEqual(
      plan.startingWeeklyKm * (1 + WEEKLY_INCREASE_PCT.beginner),
    )
  })

  it("keeps every week flat when current mileage already meets the goal", () => {
    const plan = generateTrainingPlan({
      currentMileageKm: 16,
      experienceLevel: "intermediate",
      goalDistanceKm: 12,
      raceDate: dateAfterDays(4 * 7 + 6),
      startDate: START_DATE,
    })

    expect(plan.weeks).toBe(4)
    expect(plan.reachedGoal).toBe(true)
    expect(plan.startingWeeklyKm).toBe(16)
    expect(plan.peakWeeklyKm).toBe(16)
    expect(weeklySessionTotals(plan.sessions)).toEqual([16, 16, 16, 16])
  })

    it.each([
      ["beginner", 3],
      ["intermediate", 4],
      ["advanced", 5],
    ] as const)(
      "keeps the progression matrix internally consistent for %s",
      (experienceLevel, sessionsPerWeek) => {
        const plan = planForLevel(experienceLevel)
        const totals = weeklySessionTotals(plan.sessions)

        expect(plan.sessions).toHaveLength(plan.weeks * sessionsPerWeek)
        expect(totals).toHaveLength(plan.weeks)
        expect(plan.startingWeeklyKm).toBe(20)
        expect(Math.abs(plan.peakWeeklyKm - Math.max(...totals))).toBeLessThanOrEqual(0.2)
        expect(totals.every((total) => total <= 30)).toBe(true)
      },
    )

  it("continues growing from zero using the 1 km weekly growth-step floor", () => {
    const plan = generateTrainingPlan({
      currentMileageKm: 0,
      experienceLevel: "beginner",
      goalDistanceKm: 5,
      raceDate: dateAfterDays(5 * 7 + 6),
      startDate: START_DATE,
    })
    const totals = weeklySessionTotals(plan.sessions)

    expect(plan.startingWeeklyKm).toBe(0)
    expect(totals.map((distance) => Math.round(distance * 10) / 10)).toEqual([
      0, 0.9, 2.1, 3, 3.9,
    ])
    expect(
      totals.every(
        (distance, index) => index === 0 || distance > totals[index - 1],
      ),
    ).toBe(true)
  })

  it("places sessions on the configured weekdays and before race day", () => {
    const experienceLevel = "intermediate"
    const raceDate = dateAfterDays(3 * 7 + 6)
    const plan = generateTrainingPlan({
      currentMileageKm: 20,
      experienceLevel,
      goalDistanceKm: 30,
      raceDate,
      startDate: START_DATE,
    })

    expect(plan.sessions).toHaveLength(
      plan.weeks * SESSIONS_PER_WEEK[experienceLevel],
    )
    for (const session of plan.sessions) {
      const sessionDay = Date.parse(`${session.date}T00:00:00.000Z`)
      const weekStart =
        Date.parse(`${START_DATE}T00:00:00.000Z`) +
        (session.weekNumber - 1) * 7 * MILLISECONDS_PER_DAY
      const weekday = Math.floor(
        (sessionDay - weekStart) / MILLISECONDS_PER_DAY,
      )

      expect(WEEKDAY_PATTERN[experienceLevel]).toContain(weekday)
      expect(session.date < raceDate).toBe(true)
    }
  })

  it.each([
    ["beginner", 25],
    ["intermediate", 30],
    ["advanced", 30],
  ] as const)(
    "produces a 1-week plan at the database's minimum 7-day race horizon for %s",
    (experienceLevel, goalDistanceKm) => {
      const raceDate = dateAfterDays(7)
      const plan = generateTrainingPlan({
        currentMileageKm: 20,
        experienceLevel,
        goalDistanceKm,
        raceDate,
        startDate: START_DATE,
      })

      expect(plan.weeks).toBe(1)
      expect(plan.peakWeeklyKm).toBeLessThanOrEqual(
        plan.startingWeeklyKm * (1 + WEEKLY_INCREASE_PCT[experienceLevel]),
      )
      expect(plan.sessions).toHaveLength(SESSIONS_PER_WEEK[experienceLevel])
      for (const session of plan.sessions) {
        expect(session.distanceKm).toBeGreaterThan(0)
        expect(session.date < raceDate).toBe(true)
      }
    },
  )

  // Pins current defensive behavior for a startDate/raceDate gap the DB's
  // own `race_date >= current_date + 7 days` constraint should already
  // prevent from reaching this function — not an intentionally designed case.
  it.each([
    ["a zero-day gap", 0],
    ["a negative one-day gap", -1],
  ] as const)(
    "never produces a negative or invalid plan for %s",
    (_label, dayOffset) => {
      const plan = generateTrainingPlan({
        currentMileageKm: 20,
        experienceLevel: "intermediate",
        goalDistanceKm: 30,
        raceDate: dateAfterDays(dayOffset),
        startDate: START_DATE,
      })

      expect(plan.weeks).toBeGreaterThanOrEqual(1)
      expect(Number.isFinite(plan.peakWeeklyKm)).toBe(true)
      expect(plan.peakWeeklyKm).toBeGreaterThanOrEqual(0)
      for (const session of plan.sessions) {
        expect(Number.isFinite(session.distanceKm)).toBe(true)
        expect(session.distanceKm).toBeGreaterThanOrEqual(0)
      }
    },
  )
})
