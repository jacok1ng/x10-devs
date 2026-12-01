import { SymbolView } from "expo-symbols"
import { useRef, useState } from "react"
import { Platform, ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { Button } from "@/components/button"
import { Card } from "@/components/card"
import { EmptyState } from "@/components/empty-state"
import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from "@/constants/theme"
import { useProfile } from "@/hooks/use-profile"
import { useTheme } from "@/hooks/use-theme"
import { useTrainingPlan } from "@/hooks/use-training-plan"
import { resolveHomeState } from "@/lib/home-state"

export default function HomeScreen() {
  const theme = useTheme()
  const safeAreaInsets = useSafeAreaInsets()
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  }
  const { profile, isLoading: isProfileLoading } = useProfile()
  const { plan, sessions, isLoading, error, generatePlan, deletePlan } = useTrainingPlan()
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const actionPending = useRef(false)

  const isScreenLoading = isLoading || isProfileLoading
  const isProfileComplete = Boolean(
    profile &&
    profile.experience_level !== null &&
    profile.current_mileage_km !== null &&
    profile.goal_type !== null &&
    profile.goal_distance_km !== null &&
    profile.race_date !== null,
  )
  const homeState = resolveHomeState({
    isLoading: isScreenLoading,
    planExists: plan !== null,
    isProfileComplete,
    generationError: actionError,
  })
  const actionDisabled =
    isScreenLoading || isGenerating || isDeleting || isDeleteConfirming || !isProfileComplete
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
    if (actionPending.current) {
      return
    }

    actionPending.current = true
    setActionError(null)
    setIsGenerating(true)
    const result = await generatePlan()
    setActionError(result.error)
    setIsGenerating(false)
    actionPending.current = false
  }

  async function handleDeletePlan() {
    if (!isDeleteConfirming || actionPending.current) {
      return
    }

    actionPending.current = true
    setActionError(null)
    setIsDeleting(true)
    const result = await deletePlan()
    setActionError(result.error)
    if (!result.error) {
      setIsDeleteConfirming(false)
    }
    setIsDeleting(false)
    actionPending.current = false
  }

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.contentContainer,
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingBottom: insets.bottom,
        },
        Platform.OS === "web" && {
          paddingTop: Spacing.six,
          paddingBottom: Spacing.six + Spacing.five,
        },
      ]}
    >
      <ThemedView style={styles.container}>
        <Card style={styles.heading}>
          {plan && !isScreenLoading && (
            <View style={[styles.headingIcon, { backgroundColor: theme.surfaceHigh }]}>
              <SymbolView
                name={{ ios: "checkmark.seal.fill", android: "verified", web: "verified" }}
                tintColor={theme.accent}
                size={36}
              />
            </View>
          )}
          <ThemedText type="title" style={styles.headingText}>Training plan</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.headingText}>
            {plan ? "Your plan at a glance" : "Build a plan for your next race"}
          </ThemedText>
        </Card>

        {homeState === "loading" ? (
          <ThemedText themeColor="textSecondary">
            Loading your plan...
          </ThemedText>
        ) : plan && homeState === "plan" ? (
          <>
            <View style={styles.summary}>
              <ThemedText type="headline">Plan summary</ThemedText>
              <View style={styles.metricRow}>
                <SummaryTile label="Duration" value={`${weekCount} weeks`} metric compact />
                <SummaryTile label="Race date" value={formatDate(plan.race_date)} compact />
              </View>
              <SummaryTile
                label="Weekly distance"
                value={`${plan.starting_weekly_km.toFixed(1)} km to ${plan.peak_weekly_km.toFixed(1)} km`}
              />
              {!plan.reached_goal && (
                <ThemedText type="subhead" themeColor="textSecondary">
                  This plan does not fully reach your goal distance.
                </ThemedText>
              )}
            </View>

            <Card style={styles.card}>
              <ThemedText type="headline">Week 1</ThemedText>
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

        {homeState === "incomplete-profile" && (
          <ThemedText type="subhead" themeColor="textSecondary">
            Complete your profile before generating a training plan.
          </ThemedText>
        )}

        {(actionError ?? error) && (
          <ThemedText type="subhead" themeColor="error">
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

        {plan && !isScreenLoading && (
          <Card style={styles.summary}>
            {isDeleteConfirming ? (
              <>
                <ThemedText type="subhead" themeColor="error">
                  Delete your entire plan and all its sessions? This cannot be undone.
                </ThemedText>
                <Button
                  title="Yes, delete entire plan"
                  variant="secondary"
                  style={{ borderColor: theme.error }}
                  loading={isDeleting}
                  disabled={isGenerating}
                  onPress={handleDeletePlan}
                />
                <Button
                  title="Cancel"
                  variant="ghost"
                  disabled={isDeleting}
                  onPress={() => setIsDeleteConfirming(false)}
                />
              </>
            ) : (
              <Button
                title="Delete training plan"
                variant="secondary"
                style={{ borderColor: theme.error }}
                disabled={isGenerating || isDeleting}
                onPress={() => {
                  setActionError(null)
                  setIsDeleteConfirming(true)
                }}
              />
            )}
          </Card>
        )}
      </ThemedView>
    </ScrollView>
  )
}

function SummaryTile({
  label,
  value,
  metric = false,
  compact = false,
}: {
  label: string
  value: string
  metric?: boolean
  compact?: boolean
}) {
  return (
    <Card style={[styles.metricTile, compact && styles.compactTile]}>
      <ThemedText type="labelSmall" themeColor="textSecondary" style={styles.metricLabel}>
        {label}
      </ThemedText>
      <ThemedText type={metric ? "metric" : "headline"}>
        {value}
      </ThemedText>
    </Card>
  )
}

function SessionRow({
  date,
  distanceKm,
}: {
  date: string
  distanceKm: number
}) {
  const theme = useTheme()
  const sessionDate = new Date(`${date}T12:00:00`)
  const weekday = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
  }).format(sessionDate)

  return (
    <View style={[styles.sessionRow, { backgroundColor: theme.surfaceLow }]}>
      <View style={styles.sessionDate}>
        <View style={[styles.sessionDot, { backgroundColor: theme.secondary }]} />
        <ThemedText style={styles.sessionDateText}>
          {weekday}, {formatDate(date)}
        </ThemedText>
      </View>
      <ThemedText type="headline">{distanceKm.toFixed(1)} km</ThemedText>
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
    minWidth: 0,
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  heading: {
    alignItems: "center",
    gap: Spacing.two,
    padding: Spacing.four,
    marginTop: Spacing.three,
  },
  headingIcon: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
    padding: Spacing.three,
    marginBottom: Spacing.two,
  },
  headingText: {
    textAlign: "center",
  },
  card: {
    alignSelf: "stretch",
  },
  summary: {
    gap: Spacing.two,
  },
  metricRow: {
    flexDirection: "row",
    gap: Spacing.two,
  },
  metricTile: {
    minWidth: 0,
    gap: Spacing.two,
  },
  compactTile: {
    flex: 1,
  },
  metricLabel: {
    textTransform: "uppercase",
  },
  sessionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.two,
    borderRadius: Radius.md,
    borderCurve: "continuous",
    padding: Spacing.two,
  },
  sessionDate: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    minWidth: 0,
    gap: Spacing.two,
  },
  sessionDateText: {
    flexShrink: 1,
  },
  sessionDot: {
    width: Spacing.two,
    height: Spacing.two,
    borderRadius: Radius.full,
  },
})
