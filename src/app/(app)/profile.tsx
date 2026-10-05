import { Host, Picker } from "@expo/ui"
import { useEffect, useState } from "react"
import { Keyboard, Pressable, StyleSheet, TextInput } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { RaceDateField } from "@/components/race-date-field"
import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { MaxContentWidth, Spacing } from "@/constants/theme"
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
          <ThemedText type="small" themeColor="textSecondary">
            Loading…
          </ThemedText>
        </SafeAreaView>
      </ThemedView>
    )
  }

  return (
    <Pressable style={styles.container} onPress={Keyboard.dismiss}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedText type="title" style={styles.title}>
            Profile
          </ThemedText>

          <ThemedView type="backgroundElement" style={styles.form}>
            <ThemedText type="smallBold">Current mileage (km/week)</ThemedText>
            <TextInput
              value={mileageText}
              onChangeText={setMileageText}
              placeholder="e.g. 20"
              placeholderTextColor={theme.textSecondary}
              keyboardType="decimal-pad"
              style={[styles.input, { color: theme.text }]}
            />
            {mileageText && !mileageValid ? (
              <ThemedText type="small" themeColor="textSecondary">
                Enter a number between 0 and 300.
              </ThemedText>
            ) : null}

            <ThemedText type="smallBold">Experience level</ThemedText>
            <Host matchContents={{ vertical: true }} style={styles.host}>
              <Picker
                selectedValue={experienceLevel}
                onValueChange={setExperienceLevel}
              >
                <Picker.Item label="Beginner" value="beginner" />
                <Picker.Item label="Intermediate" value="intermediate" />
                <Picker.Item label="Advanced" value="advanced" />
              </Picker>
            </Host>

            <ThemedText type="smallBold">Goal</ThemedText>
            <Host matchContents={{ vertical: true }} style={styles.host}>
              <Picker selectedValue={goalType} onValueChange={setGoalType}>
                <Picker.Item label="5K" value="5k" />
                <Picker.Item label="10K" value="10k" />
                <Picker.Item label="Half Marathon" value="half_marathon" />
                <Picker.Item label="Marathon" value="marathon" />
                <Picker.Item label="Custom" value="custom" />
              </Picker>
            </Host>

            {goalType === "custom" ? (
              <>
                <ThemedText type="smallBold">Goal distance (km)</ThemedText>
                <TextInput
                  value={customKmText}
                  onChangeText={setCustomKmText}
                  placeholder="e.g. 15"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="decimal-pad"
                  style={[styles.input, { color: theme.text }]}
                />
                {customKmText && !customKmValid ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    Enter a number greater than 0.
                  </ThemedText>
                ) : null}
              </>
            ) : null}

            <ThemedText type="smallBold">Race date</ThemedText>
            <RaceDateField value={raceDate} onValueChange={setRaceDate} />
            {raceDate && !raceDateValid ? (
              <ThemedText type="small" themeColor="textSecondary">
                Race date must be at least 7 days from today.
              </ThemedText>
            ) : null}

            {error ? (
              <ThemedText type="small" themeColor="textSecondary">
                {error}
              </ThemedText>
            ) : null}
            {savedMessage ? (
              <ThemedText type="small" themeColor="textSecondary">
                {savedMessage}
              </ThemedText>
            ) : null}

            <Pressable
              onPress={handleSave}
              disabled={isSubmitting || !canSave}
              style={({ pressed }) => [
                styles.submitButton,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="linkPrimary">Save</ThemedText>
            </Pressable>
            <Pressable
              onPress={signOut}
              style={({ pressed }) => [
                styles.submitButton,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="linkPrimary">Sign out</ThemedText>
            </Pressable>
          </ThemedView>
        </SafeAreaView>
      </ThemedView>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
  },
  title: {
    marginBottom: Spacing.five,
  },
  form: {
    width: "100%",
    maxWidth: MaxContentWidth / 2,
    borderRadius: Spacing.two,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  input: {
    borderRadius: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  host: {
    width: "100%",
  },
  submitButton: {
    alignItems: "center",
    paddingVertical: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
})
