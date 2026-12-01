import { describe, expect, it, vi } from "vitest"

vi.mock("expo-symbols", () => ({
  SymbolView: () => null,
}))

vi.mock("react-native", () => ({
  View: ({ children }: { children: unknown }) => ({ type: "view", children }),
  Platform: { select: (values: Record<string, unknown>) => values.web ?? values.default },
}))

vi.mock("@/hooks/use-theme", () => ({
  useTheme: () => ({ surfaceHigh: "#fff", accentBright: "#000" }),
}))

vi.mock("@/components/themed-text", () => ({
  ThemedText: ({
    children,
  }: {
    children: unknown
  }) => ({ type: "text", children }),
}))

const { EmptyState } = await import("@/components/empty-state")

function textContent(value: unknown): string {
  if (typeof value === "string") {
    return value
  }
  if (!value || typeof value !== "object") {
    return ""
  }
  const node = value as { children?: unknown }
  const children = node.children ?? (value as { props?: { children?: unknown } }).props?.children
  return Array.isArray(children)
    ? children.map(textContent).join("")
    : textContent(children)
}

describe("empty-state guardrail", () => {
  it("renders a visible next-step message when no plan exists", () => {
    const rendered = EmptyState({
      icon: { ios: "calendar.badge.plus", android: "event_available", web: "event_available" },
      title: "No training plan yet",
      description: "Generate a plan to see your weekly schedule here.",
    })

    expect(textContent(rendered)).toContain("No training plan yet")
    expect(textContent(rendered)).toContain("Generate a plan")
  })

  it("renders a visible explanation for an incomplete profile", () => {
    const rendered = EmptyState({
      icon: { ios: "calendar.badge.plus", android: "event_available", web: "event_available" },
      title: "Complete your profile",
      description: "Add your running details before generating a plan.",
    })

    expect(textContent(rendered)).toContain("Complete your profile")
    expect(textContent(rendered)).toContain("before generating")
  })
})
