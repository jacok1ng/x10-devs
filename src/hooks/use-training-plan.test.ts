import { beforeEach, describe, expect, it, vi } from "vitest"

let rerender = () => {}
let focusCallback: (() => void) | null = null
let hookState: unknown[] = []
let refState: unknown[] = []
let hookIndex = 0

vi.mock("react", () => ({
  useCallback: (callback: unknown) => callback,
  useEffect: () => undefined,
  useRef: (initialValue: unknown) => {
    const index = hookIndex++
    if (!(index in refState)) {
      refState[index] = initialValue
    }
    return { get current() { return refState[index] }, set current(value) { refState[index] = value } }
  },
  useState: (initialValue: unknown) => {
    const index = hookIndex++
    if (!(index in hookState)) {
      hookState[index] = initialValue
    }
    return [
      hookState[index],
      (value: unknown) => {
        hookState[index] =
          typeof value === "function"
            ? (value as (current: unknown) => unknown)(hookState[index])
            : value
        rerender()
      },
    ]
  },
}))

vi.mock("expo-router", () => ({
  useFocusEffect: (callback: () => void) => {
    focusCallback = callback
  },
}))

const session = {
  user: { id: "user-1" },
} as never

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ session, isLoading: false }),
}))

vi.mock("@/hooks/use-profile", () => ({
  useProfile: () => ({
    profile: {
      id: "user-1",
      experience_level: "beginner",
      current_mileage_km: 20,
      goal_type: "5k",
      goal_distance_km: 5,
      race_date: "2027-01-01",
    },
    isLoading: false,
  }),
}))

type QueryResponse = { data?: unknown; error?: { message: string } | null }
const responses: QueryResponse[] = []

function queryForResponse(response: QueryResponse) {
  const query = {
    delete: () => query,
    eq: () => query,
    insert: () => query,
    order: () => query,
    select: () => query,
    update: () => query,
    maybeSingle: async () => response,
    single: async () => response,
    then: (resolve: (value: QueryResponse) => unknown) =>
      Promise.resolve(response).then(resolve),
  }
  return query
}

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => queryForResponse(responses.shift() ?? { data: null, error: null }),
  },
}))

const { useTrainingPlan } = await import("@/hooks/use-training-plan")
const invokeTrainingPlan = useTrainingPlan

function renderHook() {
  hookIndex = 0
  let result: ReturnType<typeof useTrainingPlan>
  rerender = () => {
    hookIndex = 0
    result = invokeTrainingPlan()
  }
  rerender()
  return () => result
}

const existingPlan = {
  id: "plan-1",
  user_id: "user-1",
  created_at: "2026-01-01T00:00:00Z",
  experience_level: "beginner",
  goal_type: "5k",
  goal_distance_km: 5,
  race_date: "2027-01-01",
  weekly_increase_pct: 0.05,
  sessions_per_week: 3,
  starting_weekly_km: 20,
  peak_weekly_km: 20,
  reached_goal: true,
} as const

const existingSession = {
  id: "session-1",
  plan_id: "plan-1",
  user_id: "user-1",
  week_number: 1,
  session_date: "2026-12-07",
  distance_km: 6.7,
  completed_at: null,
  tempo: null,
  notes: null,
} as const

async function loadExistingPlan(getResult: () => ReturnType<typeof useTrainingPlan>) {
  responses.push(
    { data: existingPlan, error: null },
    { data: [existingSession], error: null },
  )
  focusCallback?.()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(getResult().sessions).toEqual([existingSession])
}

beforeEach(() => {
  responses.length = 0
  hookState = []
  refState = []
  focusCallback = null
})

describe("useTrainingPlan mutations", () => {
  it("updates local session state only after persistence succeeds", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    const updatedSession = { ...existingSession, distance_km: 8 }
    responses.push({ data: updatedSession, error: null })

    expect(await getResult().updateSessionDistance("session-1", 8)).toEqual({
      error: null,
    })
    expect(getResult().sessions).toEqual([updatedSession])
  })

  it("surfaces update errors and preserves the existing session", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    responses.push({ data: null, error: { message: "update failed" } })

    expect(await getResult().updateSessionDistance("session-1", 8)).toEqual({
      error: "update failed",
    })
    expect(getResult().sessions).toEqual([existingSession])
    expect(getResult().error).toBe("update failed")
  })

  it("rejects a racing edit without duplicating local state", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    let resolveUpdate!: (value: QueryResponse) => void
    responses.push({
      data: new Promise<QueryResponse>((resolve) => {
        resolveUpdate = resolve
      }),
    })

    const first = getResult().updateSessionDistance("session-1", 8)
    const second = await getResult().updateSessionDistance("session-1", 9)
    expect(second.error).toBe("Wait for the current change to finish")
    resolveUpdate({ data: { ...existingSession, distance_km: 8 }, error: null })
    await first
    expect(getResult().sessions).toHaveLength(1)
  })

  it("surfaces delete errors and keeps the session visible", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    responses.push({ data: null, error: { message: "delete failed" } })

    expect(await getResult().deleteSession("session-1")).toEqual({
      error: "delete failed",
    })
    expect(getResult().sessions).toEqual([existingSession])
  })

  it("removes a session only after a successful delete", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    responses.push({ data: { id: "session-1" }, error: null })

    expect(await getResult().deleteSession("session-1")).toEqual({ error: null })
    expect(getResult().sessions).toEqual([])
  })

  it("surfaces plan deletion errors and preserves plan state", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    responses.push({ data: null, error: { message: "plan delete failed" } })

    expect(await getResult().deletePlan()).toEqual({
      error: "plan delete failed",
    })
    expect(getResult().plan).toEqual(existingPlan)
    expect(getResult().sessions).toEqual([existingSession])
  })

  it("clears plan and session state only after successful plan deletion", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    responses.push({ data: { id: "plan-1" }, error: null })

    expect(await getResult().deletePlan()).toEqual({ error: null })
    expect(getResult().plan).toBeNull()
    expect(getResult().sessions).toEqual([])
  })

  it("surfaces confirm errors without marking the session complete", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    responses.push({ data: null, error: { message: "confirm failed" } })

    expect(
      await getResult().confirmSession("session-1", { tempo: "easy", notes: null }),
    ).toEqual({ error: "confirm failed" })
    expect(getResult().sessions).toEqual([existingSession])
  })

  it("replaces a session after confirmation succeeds", async () => {
    const getResult = renderHook()
    await loadExistingPlan(getResult)
    const confirmedSession = {
      ...existingSession,
      completed_at: "2026-12-07T08:00:00.000Z",
      tempo: "easy",
    }
    responses.push({ data: confirmedSession, error: null })

    expect(
      await getResult().confirmSession("session-1", {
        tempo: "easy",
        notes: null,
      }),
    ).toEqual({ error: null })
    expect(getResult().sessions).toEqual([confirmedSession])
  })
})
