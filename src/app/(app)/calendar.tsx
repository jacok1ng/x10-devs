import { useState } from "react"
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme"
import { useTheme } from "@/hooks/use-theme"
import { useTrainingPlan } from "@/hooks/use-training-plan"
import type { TrainingSessionRow } from "@/types/training-plan"

export default function CalendarScreen() {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    null,
  )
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
          <ThemedText type="subtitle">Calendar</ThemedText>
          <ThemedText themeColor="textSecondary">
            Your training sessions by week
          </ThemedText>
        </ThemedView>

        {isLoading ? (
          <ThemedText themeColor="textSecondary">
            Loading your plan...
          </ThemedText>
        ) : !plan && error ? (
          <ThemedText type="small" themeColor="textSecondary">
            {error}
          </ThemedText>
        ) : !plan ? (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="smallBold">No training plan yet</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Return to Home to generate your training plan.
            </ThemedText>
          </ThemedView>
        ) : (
          <>
            {error ? (
              <ThemedText type="small" themeColor="textSecondary">
                {error}
              </ThemedText>
            ) : null}
            {weeks.length === 0 ? (
              error ? null : (
                <ThemedView type="backgroundElement" style={styles.card}>
                  <ThemedText type="small" themeColor="textSecondary">
                    No sessions are scheduled yet.
                  </ThemedText>
                </ThemedView>
              )
            ) : (
              weeks.map(([weekNumber, weekSessions]) => (
                <ThemedView
                  key={weekNumber}
                  type="backgroundElement"
                  style={styles.card}
                >
                  <ThemedText type="smallBold">Week {weekNumber}</ThemedText>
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
                </ThemedView>
              ))
            )}
          </>
        )}
      </ThemedView>
    </ScrollView>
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
  const theme = useTheme()
  const [tempo, setTempo] = useState(session.tempo ?? "")
  const [notes, setNotes] = useState(session.notes ?? "")
  const [isSubmitting, setIsSubmitting] = useState(false)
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
    setIsSubmitting(true)
    await confirmSession(session.id, { tempo, notes })
    setIsSubmitting(false)
  }

  return (
    <ThemedView style={styles.sessionContainer}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={({ pressed }) => [styles.sessionRow, pressed && styles.pressed]}
      >
        <ThemedText style={styles.sessionDate}>
          {weekday}, {formattedDate}
        </ThemedText>
        <ThemedView style={styles.sessionSummary}>
          <ThemedText type="smallBold">
            {session.distance_km.toFixed(1)} km
          </ThemedText>
          {session.completed_at ? (
            <ThemedText type="small" themeColor="textSecondary">
              Confirmed
            </ThemedText>
          ) : null}
        </ThemedView>
      </Pressable>
      {expanded ? (
        <ThemedView style={styles.sessionForm}>
          <ThemedText type="smallBold">Tempo (optional)</ThemedText>
          <TextInput
            value={tempo}
            onChangeText={setTempo}
            placeholder="e.g. Easy, tempo, intervals"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text }]}
          />
          <ThemedText type="smallBold">Notes (optional)</ThemedText>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Add a note"
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[styles.input, styles.notesInput, { color: theme.text }]}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleConfirm}
            disabled={isSubmitting}
            style={({ pressed }) => [
              styles.confirmButton,
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="linkPrimary">
              {isSubmitting ? "Confirming..." : "Confirm"}
            </ThemedText>
          </Pressable>
        </ThemedView>
      ) : null}
    </ThemedView>
  )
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
  sessionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
  },
  sessionContainer: {
    gap: Spacing.three,
  },
  sessionSummary: {
    alignItems: "flex-end",
    gap: Spacing.one,
  },
  sessionDate: {
    flexShrink: 1,
  },
  sessionForm: {
    gap: Spacing.two,
  },
  input: {
    borderRadius: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  notesInput: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  confirmButton: {
    alignItems: "center",
    paddingVertical: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
})
