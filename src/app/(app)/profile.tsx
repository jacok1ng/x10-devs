import { Host, Picker } from "@expo/ui"
import { useEffect, useState } from "react"
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"

import { Button } from "@/components/button"
import { Card } from "@/components/card"
import { RaceDateField } from "@/components/race-date-field"
import { TextField } from "@/components/text-field"
import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from "@/constants/theme"
import { useAuth } from "@/hooks/use-auth"
import { useProfile } from "@/hooks/use-profile"
import { useTheme } from "@/hooks/use-theme"
import {
  GOAL_TYPE_PRESET_KM,
  type ExperienceLevel,
  type GoalType,
} from "@/types/profile"

const MIN_RACE_DATE_DAYS_AHEAD = 7

function minRaceDate() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + MIN_RACE_DATE_DAYS_AHEAD)
  return date
}

export default function ProfileScreen() {
  const { signOut } = useAuth()
  const { profile, isLoading, saveProfile } = useProfile()
  const theme = useTheme()
  const insets = useSafeAreaInsets()

  const [mileageText, setMileageText] = useState("")
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>("beginner")
  const [goalType, setGoalType] = useState<GoalType>("5k")
  const [customKmText, setCustomKmText] = useState("")
  const [raceDate, setRaceDate] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!profile) {
      return
    }
    // one-time pre-fill from the fetched profile, not a cascading state update
    /* eslint-disable react-hooks/set-state-in-effect */
    if (profile.current_mileage_km !== null) {
      setMileageText(String(profile.current_mileage_km))
    }
    if (profile.experience_level) {
      setExperienceLevel(profile.experience_level)
    }
    if (profile.goal_type) {
      setGoalType(profile.goal_type)
    }
    if (profile.goal_type === "custom" && profile.goal_distance_km !== null) {
      setCustomKmText(String(profile.goal_distance_km))
    }
    if (profile.race_date) {
      setRaceDate(new Date(profile.race_date))
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [profile])

  useEffect(() => {
    if (!savedMessage) {
      return
    }
    const timeout = setTimeout(() => setSavedMessage(null), 3000)
    return () => clearTimeout(timeout)
  }, [savedMessage])

  const mileage = Number(mileageText)
  const mileageValid =
    mileageText !== "" &&
    !Number.isNaN(mileage) &&
    mileage >= 0 &&
    mileage <= 300

  const raceDateValid = raceDate !== null && raceDate >= minRaceDate()

  const customKm = Number(customKmText)
  const customKmValid =
    goalType !== "custom" ||
    (customKmText !== "" && !Number.isNaN(customKm) && customKm > 0)

  const canSave = mileageValid && raceDateValid && customKmValid

  async function handleSave() {
    setError(null)
    setSavedMessage(null)
    setIsSubmitting(true)
    const goalDistanceKm =
      goalType === "custom" ? customKm : GOAL_TYPE_PRESET_KM[goalType]
    const { error: saveError } = await saveProfile({
      experience_level: experienceLevel,
      current_mileage_km: mileage,
      goal_type: goalType,
      goal_distance_km: goalDistanceKm,
      race_date: raceDate ? raceDate.toISOString().slice(0, 10) : null,
    })
    setIsSubmitting(false)
    if (saveError) {
      setError(saveError)
    } else {
      setSavedMessage("Saved")
    }
  }

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedText type="subhead" themeColor="textSecondary">
            Loading…
          </ThemedText>
        </SafeAreaView>
      </ThemedView>
    )
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[styles.safeArea, { paddingBottom: insets.bottom + BottomTabInset + Spacing.four }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <ThemedText type="title" style={styles.title}>
              Profile
            </ThemedText>

            <Card style={styles.form}>
              <TextField
                label="Current mileage (km/week)"
                value={mileageText}
                onChangeText={setMileageText}
                placeholder="e.g. 20"
                keyboardType="decimal-pad"
                error={
                  mileageText && !mileageValid
                    ? "Enter a number between 0 and 300."
                    : undefined
                }
              />

              <View style={styles.field}>
                <ThemedText type="label">Experience level</ThemedText>
                <Host
                  matchContents={{ vertical: true }}
                  colorScheme="dark"
                  seedColor={theme.accentBright}
                  style={[styles.host, { backgroundColor: theme.surfaceHigh }]}
                >
                  <Picker
                    selectedValue={experienceLevel}
                    onValueChange={setExperienceLevel}
                  >
                    <Picker.Item label="Beginner" value="beginner" />
                    <Picker.Item label="Intermediate" value="intermediate" />
                    <Picker.Item label="Advanced" value="advanced" />
                  </Picker>
                </Host>
              </View>

              <View style={styles.field}>
                <ThemedText type="label">Goal</ThemedText>
                <Host
                  matchContents={{ vertical: true }}
                  colorScheme="dark"
                  seedColor={theme.accentBright}
                  style={[styles.host, { backgroundColor: theme.surfaceHigh }]}
                >
                  <Picker selectedValue={goalType} onValueChange={setGoalType}>
                    <Picker.Item label="5K" value="5k" />
                    <Picker.Item label="10K" value="10k" />
                    <Picker.Item label="Half Marathon" value="half_marathon" />
                    <Picker.Item label="Marathon" value="marathon" />
                    <Picker.Item label="Custom" value="custom" />
                  </Picker>
                </Host>
              </View>

              {goalType === "custom" ? (
                <TextField
                  label="Goal distance (km)"
                  value={customKmText}
                  onChangeText={setCustomKmText}
                  placeholder="e.g. 15"
                  keyboardType="decimal-pad"
                  error={
                    customKmText && !customKmValid
                      ? "Enter a number greater than 0."
                      : undefined
                  }
                />
              ) : null}

              <View style={styles.field}>
                <ThemedText type="label">Race date</ThemedText>
                <RaceDateField value={raceDate} onValueChange={setRaceDate} />
              </View>
              {raceDate && !raceDateValid ? (
                <ThemedText type="subhead" themeColor="error">
                  Race date must be at least 7 days from today.
                </ThemedText>
              ) : null}

              {error ? (
                <ThemedText type="subhead" themeColor="error" accessibilityLiveRegion="polite">
                  {error}
                </ThemedText>
              ) : null}
              {savedMessage ? (
                <ThemedText type="subhead" themeColor="success" accessibilityLiveRegion="polite">
                  {savedMessage}
                </ThemedText>
              ) : null}

              <Button
                title="Save"
                variant="primary"
                loading={isSubmitting}
                disabled={isSubmitting || !canSave}
                onPress={handleSave}
              />
              <Button title="Sign out" variant="ghost" onPress={signOut} />
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    gap: Spacing.four,
  },
  title: {
    paddingTop: Spacing.four,
  },
  form: {
    alignSelf: "stretch",
  },
  host: {
    width: "100%",
    borderRadius: Radius.lg,
    borderCurve: "continuous",
    paddingHorizontal: Spacing.two,
  },
  field: {
    gap: Spacing.two,
  },
})
