import { beforeEach, describe, expect, it, vi } from "vitest"

let profileState: unknown = null
let rerender = () => undefined

vi.mock("react", () => ({
  useEffect: () => undefined,
  useState: (initialValue: unknown) => {
    profileState ??= initialValue
    const setProfile = (value: unknown) => {
      profileState = value
      rerender()
    }
    return [profileState, setProfile]
  },
}))

const responses: { error: { message: string } | null }[] = []
function queryForResponse(response: { error: { message: string } | null }) {
  const query = {
    eq: () => query,
    upsert: () => query,
    then: (resolve: (value: typeof response) => unknown) =>
      Promise.resolve(response).then(resolve),
  }
  return query
}

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => queryForResponse(responses.shift() ?? { error: null }),
  },
}))

const session = { user: { id: "user-1" } } as never
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ session, isLoading: false }),
}))

const { useProfile } = await import("@/hooks/use-profile")
const invokeProfile = useProfile

function renderHook() {
  let result: ReturnType<typeof useProfile>
  rerender = () => {
    result = invokeProfile()
  }
  rerender()
  return () => result
}

beforeEach(() => {
  profileState = null
  responses.length = 0
})

describe("useProfile persistence", () => {
  it("updates the local profile after a successful save", async () => {
    responses.push({ error: null })
    const input = {
      experience_level: "beginner" as const,
      current_mileage_km: 20,
      goal_type: "5k" as const,
      goal_distance_km: 5,
      race_date: "2027-01-01",
    }

    const getResult = renderHook()
    expect(await getResult().saveProfile(input)).toEqual({ error: null })
    expect(getResult().profile).toEqual({ id: "user-1", ...input })
  })

  it("returns backend errors without replacing the local profile", async () => {
    const existing = {
      id: "user-1",
      experience_level: "beginner" as const,
      current_mileage_km: 20,
      goal_type: "5k" as const,
      goal_distance_km: 5,
      race_date: "2027-01-01",
    }
    profileState = existing
    responses.push({ error: { message: "profile save failed" } })
    const getResult = renderHook()

    expect(
      await getResult().saveProfile({
        experience_level: "advanced",
        current_mileage_km: 30,
        goal_type: "10k",
        goal_distance_km: 10,
        race_date: "2027-02-01",
      }),
    ).toEqual({ error: "profile save failed" })
    expect(getResult().profile).toEqual(existing)
  })
})
