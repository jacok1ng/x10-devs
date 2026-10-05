import { useState } from "react"
import { Platform, ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { Button } from "@/components/button"
import { Card } from "@/components/card"
import { EmptyState } from "@/components/empty-state"
import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme"
import { useProfile } from "@/hooks/use-profile"
import { useTheme } from "@/hooks/use-theme"
import { useTrainingPlan } from "@/hooks/use-training-plan"

export default function HomeScreen() {
  const theme = useTheme()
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
      style={[styles.scrollView, { backgroundColor: theme.background }]}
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
          <ThemedText type="title">Training plan</ThemedText>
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
            <Card style={styles.card}>
              <ThemedText type="label">Plan summary</ThemedText>
              <View style={styles.summaryRows}>
                <SummaryRow label="Duration" value={`${weekCount} weeks`} />
                <SummaryRow
                  label="Weekly distance"
                  value={`${plan.starting_weekly_km.toFixed(1)} km to ${plan.peak_weekly_km.toFixed(1)} km`}
                />
                <SummaryRow
                  label="Race date"
                  value={formatDate(plan.race_date)}
                />
              </View>
              {!plan.reached_goal && (
                <ThemedText type="subhead" themeColor="textSecondary">
                  This plan does not fully reach your goal distance.
                </ThemedText>
              )}
            </Card>

            <Card style={styles.card}>
              <ThemedText type="label">Week 1</ThemedText>
              {firstWeekSessions.length > 0 ? (
                firstWeekSessions.map((session) => (
                  <SessionRow
                    key={session.id}
                    date={session.session_date}
                    distanceKm={session.distance_km}
                  />
                ))
              ) : (
                <ThemedText type="subhead" themeColor="textSecondary">
                  No sessions scheduled.
                </ThemedText>
              )}
            </Card>
          </>
        ) : (
          <EmptyState
            icon={{
              ios: "calendar.badge.plus",
              android: "event_available",
              web: "event_available",
            }}
            title="No training plan yet"
            description="Generate a plan to see your weekly schedule here."
          />
        )}

        {!isProfileComplete && !isScreenLoading && (
          <ThemedText type="subhead" themeColor="textSecondary">
            Complete your profile before generating a training plan.
          </ThemedText>
        )}

        {(actionError ?? error) && (
          <ThemedText type="subhead" themeColor="textSecondary">
            {actionError ?? error}
          </ThemedText>
        )}

        {!isScreenLoading && (
          <Button
            title={plan ? "Regenerate" : "Generate my training plan"}
            loading={isGenerating}
            disabled={actionDisabled}
            onPress={handleGeneratePlan}
          />
        )}
      </ThemedView>
    </ScrollView>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <ThemedText type="subhead" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="label" style={styles.summaryValue}>
        {value}
      </ThemedText>
    </View>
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
    <View style={styles.sessionRow}>
      <ThemedText>
        {weekday}, {formatDate(date)}
      </ThemedText>
      <ThemedText type="label">{distanceKm.toFixed(1)} km</ThemedText>
    </View>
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
  },
  summaryRows: {
    gap: Spacing.three,
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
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
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
  },
})
