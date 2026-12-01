import { describe, expect, it } from "vitest"

import { resolveHomeState } from "@/lib/home-state"

describe("resolveHomeState", () => {
  it("prioritizes loading while profile or plan data is unresolved", () => {
    expect(resolveHomeState({
      isLoading: true,
      planExists: false,
      isProfileComplete: false,
      generationError: null,
    })).toBe("loading")
  })

  it("shows the incomplete-profile guardrail before generating", () => {
    expect(resolveHomeState({
      isLoading: false,
      planExists: false,
      isProfileComplete: false,
      generationError: null,
    })).toBe("incomplete-profile")
  })

  it("shows no-plan only after profile completion", () => {
    expect(resolveHomeState({
      isLoading: false,
      planExists: false,
      isProfileComplete: true,
      generationError: null,
    })).toBe("no-plan")
  })

  it("shows generation failure ahead of empty-plan fallback", () => {
    expect(resolveHomeState({
      isLoading: false,
      planExists: false,
      isProfileComplete: true,
      generationError: "Unable to generate",
    })).toBe("generation-error")
  })

  it("shows the existing plan state", () => {
    expect(resolveHomeState({
      isLoading: false,
      planExists: true,
      isProfileComplete: true,
      generationError: null,
    })).toBe("plan")
  })
})
