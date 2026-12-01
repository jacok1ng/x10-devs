export type HomeState =
  | "loading"
  | "plan"
  | "no-plan"
  | "incomplete-profile"
  | "generation-error"

export function resolveHomeState({
  isLoading,
  planExists,
  isProfileComplete,
  generationError,
}: {
  isLoading: boolean
  planExists: boolean
  isProfileComplete: boolean
  generationError: string | null
}): HomeState {
  if (isLoading) {
    return "loading"
  }
  if (generationError) {
    return "generation-error"
  }
  if (planExists) {
    return "plan"
  }
  if (!isProfileComplete) {
    return "incomplete-profile"
  }
  return "no-plan"
}
