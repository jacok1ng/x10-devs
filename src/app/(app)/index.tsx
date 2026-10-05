import { useState } from "react"
import { Platform, Pressable, ScrollView, StyleSheet } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme"
import { useProfile } from "@/hooks/use-profile"
import { useTrainingPlan } from "@/hooks/use-training-plan"

export default function HomeScreen() {
  const safeAreaInsets = useSafeAreaInsets()
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  }
  const { profile, isLoading: isProfileLoading } = useProfile()
  const { plan, sessions, isLoading, error, generatePlan } = useTrainingPlan()
  const [isGenerating, setIsGenerating] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const isScreenLoading = isLoading || isProfileLoading
  const isProfileComplete = Boolean(
    profile &&
    profile.experience_level !== null &&
    profile.current_mileage_km !== null &&
    profile.goal_type !== null &&
    profile.goal_distance_km !== null &&
    profile.race_date !== null,
  )
  const actionDisabled = isScreenLoading || isGenerating || !isProfileComplete
  const weekCount = sessions.reduce(
    (latestWeek, session) => Math.max(latestWeek, session.week_number),
    0,
  )
  const firstWeekSessions = sessions
    .filter((session) => session.week_number === 1)
    .sort((first, second) =>
      first.session_date.localeCompare(second.session_date),
    )

  async function handleGeneratePlan() {
    setActionError(null)
    setIsGenerating(true)
    const result = await generatePlan()
    setActionError(result.error)
    setIsGenerating(false)
  }

  return (
    <ScrollView
      style={styles.scrollView}
      contentInset={insets}
      contentContainerStyle={[
        styles.contentContainer,
        Platform.select({
          android: {
            paddingTop: insets.top,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingBottom: insets.bottom,
          },
          web: {
            paddingTop: Spacing.six,
            paddingBottom: Spacing.four,
          },
        }),
      ]}
    >
      <ThemedView style={styles.container}>
        <ThemedView style={styles.heading}>
          <ThemedText type="subtitle">Training plan</ThemedText>
          <ThemedText themeColor="textSecondary">
            {plan ? "Your plan at a glance" : "Build a plan for your next race"}
          </ThemedText>
        </ThemedView>

        {isScreenLoading ? (
          <ThemedText themeColor="textSecondary">
            Loading your plan...
          </ThemedText>
        ) : plan ? (
          <>
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">Plan summary</ThemedText>
              <ThemedView style={styles.summaryRows}>
                <SummaryRow label="Duration" value={`${weekCount} weeks`} />
                <SummaryRow
                  label="Weekly distance"
                  value={`${plan.starting_weekly_km.toFixed(1)} km to ${plan.peak_weekly_km.toFixed(1)} km`}
                />
                <SummaryRow
                  label="Race date"
                  value={formatDate(plan.race_date)}
                />
              </ThemedView>
              {!plan.reached_goal && (
                <ThemedText type="small" themeColor="textSecondary">
                  This plan does not fully reach your goal distance.
                </ThemedText>
              )}
            </ThemedView>

            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">Week 1</ThemedText>
              {firstWeekSessions.length > 0 ? (
                firstWeekSessions.map((session) => (
                  <SessionRow
                    key={session.id}
                    date={session.session_date}
                    distanceKm={session.distance_km}
                  />
                ))
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No sessions scheduled.
                </ThemedText>
              )}
            </ThemedView>
          </>
        ) : (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">No training plan yet</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Generate a plan to see your weekly schedule here.
            </ThemedText>
          </ThemedView>
        )}

        {!isProfileComplete && !isScreenLoading && (
          <ThemedText type="small" themeColor="textSecondary">
            Complete your profile before generating a training plan.
          </ThemedText>
        )}

        {(actionError ?? error) && (
          <ThemedText type="small" themeColor="textSecondary">
            {actionError ?? error}
          </ThemedText>
        )}

        {!isScreenLoading && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: actionDisabled }}
            disabled={actionDisabled}
            onPress={handleGeneratePlan}
            style={({ pressed }) => [
              pressed && !actionDisabled && styles.pressed,
              actionDisabled && styles.disabled,
            ]}
          >
            <ThemedView type="backgroundSelected" style={styles.actionButton}>
              <ThemedText type="smallBold">
                {isGenerating
                  ? "Generating..."
                  : plan
                    ? "Regenerate"
                    : "Generate my training plan"}
              </ThemedText>
            </ThemedView>
          </Pressable>
        )}
      </ThemedView>
    </ScrollView>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView style={styles.summaryRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.summaryValue}>
        {value}
      </ThemedText>
    </ThemedView>
  )
}

function SessionRow({
  date,
  distanceKm,
}: {
  date: string
  distanceKm: number
}) {
  const sessionDate = new Date(`${date}T12:00:00`)
  const weekday = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
  }).format(sessionDate)

  return (
    <ThemedView style={styles.sessionRow}>
      <ThemedText>
        {weekday}, {formatDate(date)}
      </ThemedText>
      <ThemedText type="smallBold">{distanceKm.toFixed(1)} km</ThemedText>
    </ThemedView>
  )
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`))
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: "row",
    justifyContent: "center",
  },
  container: {
    maxWidth: MaxContentWidth,
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  heading: {
    gap: Spacing.two,
    paddingTop: Spacing.four,
  },
  card: {
    alignSelf: "stretch",
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Spacing.two,
  },
  summaryRows: {
    gap: Spacing.three,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.three,
  },
  summaryValue: {
    flexShrink: 1,
    textAlign: "right",
  },
  sessionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
  },
  actionButton: {
    alignItems: "center",
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
})
