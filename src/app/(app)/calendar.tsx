import { useState } from "react"
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { Button } from "@/components/button"
import { Card } from "@/components/card"
import { EmptyState } from "@/components/empty-state"
import { TextField } from "@/components/text-field"
import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import {
  BottomTabInset,
  MaxContentWidth,
  Radius,
  Spacing,
} from "@/constants/theme"
import { useTheme } from "@/hooks/use-theme"
import { useTrainingPlan } from "@/hooks/use-training-plan"
import type { TrainingSessionRow } from "@/types/training-plan"

export default function CalendarScreen() {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    null,
  )
  const theme = useTheme()
  const safeAreaInsets = useSafeAreaInsets()
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  }
  const { plan, sessions, isLoading, error, confirmSession } = useTrainingPlan()
  const sessionsByWeek = new Map<number, TrainingSessionRow[]>()

  for (const session of sessions) {
    const weekSessions = sessionsByWeek.get(session.week_number) ?? []
    weekSessions.push(session)
    sessionsByWeek.set(session.week_number, weekSessions)
  }

  const weeks = [...sessionsByWeek.entries()].sort(
    ([firstWeek], [secondWeek]) => firstWeek - secondWeek,
  )

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoidingView}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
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
            paddingBottom: Spacing.four,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <ThemedView style={styles.container}>
          <ThemedView style={styles.heading}>
            <ThemedText type="title">Calendar</ThemedText>
            <ThemedText themeColor="textSecondary">
              Your training sessions by week
            </ThemedText>
          </ThemedView>

          {isLoading ? (
            <ThemedText themeColor="textSecondary">
              Loading your plan...
            </ThemedText>
          ) : !plan && error ? (
            <ThemedText type="subhead" themeColor="error">
              {error}
            </ThemedText>
          ) : !plan ? (
            <EmptyState
              icon={{
                ios: "calendar.badge.plus",
                android: "event_available",
                web: "event_available",
              }}
              title="No training plan yet"
              description="Return to Home to generate your training plan."
            />
          ) : (
            <>
              {error ? (
                <ThemedText type="subhead" themeColor="error">
                  {error}
                </ThemedText>
              ) : null}
              {weeks.length === 0 ? (
                error ? null : (
                  <EmptyState
                    icon={{
                      ios: "calendar",
                      android: "calendar_today",
                      web: "calendar_today",
                    }}
                    title="No sessions scheduled"
                    description="Check back once your plan includes sessions."
                  />
                )
              ) : (
                weeks.map(([weekNumber, weekSessions]) => (
                  <Card key={weekNumber} style={styles.card}>
                    <ThemedText type="headline">Week {weekNumber}</ThemedText>
                    {weekSessions
                      .sort((first, second) =>
                        first.session_date.localeCompare(second.session_date),
                      )
                      .map((session) => (
                        <SessionRow
                          key={session.id}
                          session={session}
                          expanded={expandedSessionId === session.id}
                          onToggle={() =>
                            setExpandedSessionId((currentId) =>
                              currentId === session.id ? null : session.id,
                            )
                          }
                          confirmSession={confirmSession}
                        />
                      ))}
                  </Card>
                ))
              )}
            </>
          )}
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function SessionRow({
  session,
  expanded,
  onToggle,
  confirmSession,
}: {
  session: TrainingSessionRow
  expanded: boolean
  onToggle: () => void
  confirmSession: (
    sessionId: string,
    input: { tempo: string | null; notes: string | null },
  ) => Promise<{ error: string | null }>
}) {
  const [tempo, setTempo] = useState(session.tempo ?? "")
  const [notes, setNotes] = useState(session.notes ?? "")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const theme = useTheme()
  const date = new Date(`${session.session_date}T12:00:00`)
  const weekday = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
  }).format(date)
  const formattedDate = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)

  async function handleConfirm() {
    setSubmitError(null)
    setIsSubmitting(true)
    const { error } = await confirmSession(session.id, { tempo, notes })
    setSubmitError(error)
    setIsSubmitting(false)
  }

  return (
    <View
      style={[
        styles.sessionContainer,
        { borderTopColor: theme.border },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => [styles.sessionRow, pressed && styles.pressed]}
      >
        <View style={styles.sessionInfo}>
          <ThemedText type="headline" style={styles.sessionDate}>
            {weekday}, {formattedDate}
          </ThemedText>
          {session.completed_at ? (
            <View
              style={[
                styles.confirmedBadge,
                { backgroundColor: theme.surfaceHigh },
              ]}
            >
              <View
                style={[
                  styles.confirmedDot,
                  { backgroundColor: theme.success },
                ]}
              />
              <ThemedText type="caption" themeColor="success">
                Confirmed
              </ThemedText>
            </View>
          ) : null}
        </View>
        <View style={styles.sessionSummary}>
          <ThemedText type="metric" themeColor="accentBright">
            {session.distance_km.toFixed(1)}
          </ThemedText>
          <ThemedText type="label" themeColor="textSecondary">
            km
          </ThemedText>
        </View>
      </Pressable>
      {expanded ? (
        <View
          style={[
            styles.sessionForm,
            { backgroundColor: theme.surfaceLow },
          ]}
        >
          <TextField
            label="Tempo (optional)"
            value={tempo}
            onChangeText={setTempo}
            placeholder="e.g. Easy, tempo, intervals"
          />
          <TextField
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Add a note"
            multiline
          />
          {submitError ? (
            <ThemedText
              type="subhead"
              themeColor="error"
              accessibilityLiveRegion="polite"
            >
              {submitError}
            </ThemedText>
          ) : null}
          <Button
            title="Confirm"
            loading={isSubmitting}
            onPress={handleConfirm}
          />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexDirection: "row",
    justifyContent: "center",
  },
  container: {
    width: "100%",
    maxWidth: MaxContentWidth,
    minWidth: 0,
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  heading: {
    gap: Spacing.two,
    paddingTop: Spacing.four,
  },
  card: {
    alignSelf: "stretch",
    gap: Spacing.two,
  },
  sessionContainer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  sessionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
    minHeight: 48,
    paddingVertical: Spacing.one,
  },
  sessionInfo: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.one,
  },
  confirmedBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: Radius.full,
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  confirmedDot: {
    borderRadius: Radius.full,
    height: Spacing.one,
    width: Spacing.one,
  },
  sessionSummary: {
    alignItems: "flex-end",
    gap: Spacing.half,
  },
  sessionDate: {
    flexShrink: 1,
  },
  sessionForm: {
    borderCurve: "continuous",
    borderRadius: Radius.lg,
    gap: Spacing.three,
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
})
