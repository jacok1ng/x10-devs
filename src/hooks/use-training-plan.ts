import { useFocusEffect } from "expo-router"
import { useCallback, useRef, useState } from "react"

import { useAuth } from "@/hooks/use-auth"
import { useProfile } from "@/hooks/use-profile"
import { supabase } from "@/lib/supabase"
import { generateTrainingPlan } from "@/lib/training-plan-generator"
import type { TrainingPlanRow, TrainingSessionRow } from "@/types/training-plan"
import { SESSIONS_PER_WEEK, WEEKLY_INCREASE_PCT } from "@/types/training-plan"

type GeneratePlanResult = { error: string | null }
type ConfirmSessionInput = { tempo: string | null; notes: string | null }
type ConfirmSessionResult = { error: string | null }
type MutationResult = { error: string | null }

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000

function nextMondayOnOrAfterToday(): string {
  const now = new Date()
  const todayDay = Math.floor(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) /
      MILLISECONDS_PER_DAY,
  )
  const weekday = new Date(todayDay * MILLISECONDS_PER_DAY).getUTCDay()
  const daysUntilMonday = (8 - weekday) % 7

  return new Date((todayDay + daysUntilMonday) * MILLISECONDS_PER_DAY)
    .toISOString()
    .slice(0, 10)
}

export function useTrainingPlan() {
  const { session, isLoading: isAuthLoading } = useAuth()
  const { profile, isLoading: isProfileLoading } = useProfile()
  const [plan, setPlan] = useState<TrainingPlanRow | null>(null)
  const [sessions, setSessions] = useState<TrainingSessionRow[]>([])
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const mutationPending = useRef(false)

  const fetchPlanOnFocus = useCallback(() => {
    if (isAuthLoading || !session) {
      return
    }

    const userId = session.user.id
    let isCurrent = true
    setLoadedUserId(null)

    async function fetchPlan() {
      try {
        const { data: fetchedPlan, error: fetchError } = await supabase
          .from("training_plans")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle()

        if (!isCurrent) {
          return
        }

        if (fetchError) {
          setPlan(null)
          setSessions([])
          setError(fetchError.message)
          setLoadedUserId(userId)
          return
        }

        if (!fetchedPlan) {
          setPlan(null)
          setSessions([])
          setError(null)
          setLoadedUserId(userId)
          return
        }

        const { data: fetchedSessions, error: sessionsError } = await supabase
          .from("training_sessions")
          .select("*")
          .eq("plan_id", fetchedPlan.id)
          .order("session_date", { ascending: true })

        if (!isCurrent) {
          return
        }

        setPlan(fetchedPlan)
        if (sessionsError) {
          setSessions([])
          setError(sessionsError.message)
        } else {
          setSessions(fetchedSessions)
          setError(null)
        }
        setLoadedUserId(userId)
      } catch (fetchError: unknown) {
        if (isCurrent) {
          setPlan(null)
          setSessions([])
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Unable to fetch training plan",
          )
          setLoadedUserId(userId)
        }
      }
    }

    fetchPlan()

    return () => {
      isCurrent = false
    }
  }, [session, isAuthLoading])

  useFocusEffect(fetchPlanOnFocus)

  async function updateSessionDistance(
    sessionId: string,
    distanceKm: number,
  ): Promise<MutationResult> {
    if (!session) {
      return { error: "Not signed in" }
    }

    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      return { error: "Enter a valid distance of 0 km or more" }
    }

    if (mutationPending.current) {
      return { error: "Wait for the current change to finish" }
    }

    mutationPending.current = true
    setError(null)

    try {
      const { data: updatedSession, error: updateError } = await supabase
        .from("training_sessions")
        .update({ distance_km: distanceKm })
        .eq("id", sessionId)
        .eq("user_id", session.user.id)
        .select("*")
        .single()

      if (updateError) {
        setError(updateError.message)
        return { error: updateError.message }
      }

      setSessions((currentSessions) =>
        currentSessions.map((trainingSession) =>
          trainingSession.id === updatedSession.id &&
          trainingSession.user_id === session.user.id
            ? updatedSession
            : trainingSession,
        ),
      )
      return { error: null }
    } catch (updateError: unknown) {
      const message =
        updateError instanceof Error
          ? updateError.message
          : "Unable to update training session"
      setError(message)
      return { error: message }
    } finally {
      mutationPending.current = false
    }
  }

  async function deleteSession(sessionId: string): Promise<MutationResult> {
    if (!session) {
      return { error: "Not signed in" }
    }

    if (mutationPending.current) {
      return { error: "Wait for the current change to finish" }
    }

    mutationPending.current = true
    setError(null)

    try {
      const { error: deleteError } = await supabase
        .from("training_sessions")
        .delete()
        .eq("id", sessionId)
        .eq("user_id", session.user.id)
        .select("id")
        .single()

      if (deleteError) {
        setError(deleteError.message)
        return { error: deleteError.message }
      }

      setSessions((currentSessions) =>
        currentSessions.filter(
          (trainingSession) =>
            trainingSession.id !== sessionId ||
            trainingSession.user_id !== session.user.id,
        ),
      )
      return { error: null }
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete training session"
      setError(message)
      return { error: message }
    } finally {
      mutationPending.current = false
    }
  }

  async function deletePlan(): Promise<MutationResult> {
    if (!session) {
      return { error: "Not signed in" }
    }

    if (mutationPending.current) {
      return { error: "Wait for the current change to finish" }
    }

    mutationPending.current = true
    setError(null)

    try {
      const { error: deleteError } = await supabase
        .from("training_plans")
        .delete()
        .eq("user_id", session.user.id)
        .select("id")
        .single()

      if (deleteError) {
        setError(deleteError.message)
        return { error: deleteError.message }
      }

      setPlan((currentPlan) =>
        currentPlan?.user_id === session.user.id ? null : currentPlan,
      )
      setSessions((currentSessions) =>
        currentSessions.filter(
          (trainingSession) => trainingSession.user_id !== session.user.id,
        ),
      )
      return { error: null }
    } catch (deleteError: unknown) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete training plan"
      setError(message)
      return { error: message }
    } finally {
      mutationPending.current = false
    }
  }

  async function generatePlan(): Promise<GeneratePlanResult> {
    if (!session) {
      return { error: "Not signed in" }
    }

    if (
      !profile ||
      profile.experience_level === null ||
      profile.current_mileage_km === null ||
      profile.goal_type === null ||
      profile.goal_distance_km === null ||
      profile.race_date === null
    ) {
      return {
        error: "Complete your profile before generating a training plan",
      }
    }

    setError(null)

    try {
      const generated = generateTrainingPlan({
        currentMileageKm: profile.current_mileage_km,
        experienceLevel: profile.experience_level,
        goalDistanceKm: profile.goal_distance_km,
        raceDate: profile.race_date,
        startDate: nextMondayOnOrAfterToday(),
      })

      const { error: deleteError } = await supabase
        .from("training_plans")
        .delete()
        .eq("user_id", session.user.id)

      if (deleteError) {
        setError(deleteError.message)
        return { error: deleteError.message }
      }

      setPlan(null)
      setSessions([])

      const { data: insertedPlan, error: insertPlanError } = await supabase
        .from("training_plans")
        .insert({
          user_id: session.user.id,
          experience_level: profile.experience_level,
          goal_type: profile.goal_type,
          goal_distance_km: profile.goal_distance_km,
          race_date: profile.race_date,
          weekly_increase_pct: WEEKLY_INCREASE_PCT[profile.experience_level],
          sessions_per_week: SESSIONS_PER_WEEK[profile.experience_level],
          starting_weekly_km: generated.startingWeeklyKm,
          peak_weekly_km: generated.peakWeeklyKm,
          reached_goal: generated.reachedGoal,
        })
        .select("*")
        .single()

      if (insertPlanError) {
        setError(insertPlanError.message)
        return { error: insertPlanError.message }
      }

      const sessionRows = generated.sessions.map((generatedSession) => ({
        plan_id: insertedPlan.id,
        user_id: session.user.id,
        week_number: generatedSession.weekNumber,
        session_date: generatedSession.date,
        distance_km: generatedSession.distanceKm,
      }))

      let insertedSessions: TrainingSessionRow[] = []
      if (sessionRows.length > 0) {
        const { data, error: insertSessionsError } = await supabase
          .from("training_sessions")
          .insert(sessionRows)
          .select("*")

        if (insertSessionsError) {
          setError(insertSessionsError.message)
          return { error: insertSessionsError.message }
        }

        insertedSessions = data
      }

      setPlan(insertedPlan)
      setSessions(insertedSessions)
      return { error: null }
    } catch (generateError: unknown) {
      const message =
        generateError instanceof Error
          ? generateError.message
          : "Unable to generate training plan"
      setError(message)
      return { error: message }
    }
  }

  async function confirmSession(
    sessionId: string,
    input: ConfirmSessionInput,
  ): Promise<ConfirmSessionResult> {
    if (!session) {
      return { error: "Not signed in" }
    }

    setError(null)

    try {
      const { data: updatedSession, error: updateError } = await supabase
        .from("training_sessions")
        .update({
          completed_at: new Date().toISOString(),
          tempo: input.tempo || null,
          notes: input.notes || null,
        })
        .eq("id", sessionId)
        .eq("user_id", session.user.id)
        .select("*")
        .single()

      if (updateError) {
        setError(updateError.message)
        return { error: updateError.message }
      }

      setSessions((currentSessions) =>
        currentSessions.map((trainingSession) =>
          trainingSession.id === updatedSession.id
            ? updatedSession
            : trainingSession,
        ),
      )
      return { error: null }
    } catch (confirmError: unknown) {
      const message =
        confirmError instanceof Error
          ? confirmError.message
          : "Unable to confirm training session"
      setError(message)
      return { error: message }
    }
  }

  return {
    plan: session && plan?.user_id === session.user.id ? plan : null,
    sessions: session
      ? sessions.filter(
          (trainingSession) => trainingSession.user_id === session.user.id,
        )
      : [],
    isLoading:
      isAuthLoading ||
      isProfileLoading ||
      (session ? loadedUserId !== session.user.id : false),
    error: session && loadedUserId === session.user.id ? error : null,
    generatePlan,
    confirmSession,
    updateSessionDistance,
    deleteSession,
    deletePlan,
  }
}
