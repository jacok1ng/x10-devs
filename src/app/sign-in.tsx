import { useState } from "react"
import { Pressable, StyleSheet } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { Button } from "@/components/button"
import { Card } from "@/components/card"
import { TextField } from "@/components/text-field"
import { ThemedText } from "@/components/themed-text"
import { ThemedView } from "@/components/themed-view"
import { MaxContentWidth, Spacing } from "@/constants/theme"
import { useAuth } from "@/hooks/use-auth"

export default function SignInScreen() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit() {
    setError(null)
    setIsSubmitting(true)
    const { error: authError } =
      mode === "sign-in"
        ? await signIn(email, password)
        : await signUp(email, password)
    setIsSubmitting(false)
    if (authError) {
      setError(authError)
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="largeTitle" style={styles.title}>
          Runing Adjuster
        </ThemedText>

        <Card style={styles.form}>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry
          />

          {error ? (
            <ThemedText type="subhead" themeColor="textSecondary">
              {error}
            </ThemedText>
          ) : null}

          <Button
            title={mode === "sign-in" ? "Sign in" : "Sign up"}
            loading={isSubmitting}
            disabled={isSubmitting || !email || !password}
            onPress={handleSubmit}
          />

          <Pressable
            onPress={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
          >
            <ThemedText type="link">
              {mode === "sign-in"
                ? "Don't have an account? Sign up"
                : "Already have an account? Sign in"}
            </ThemedText>
          </Pressable>
        </Card>
      </SafeAreaView>
    </ThemedView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.four,
  },
  title: {
    marginBottom: Spacing.five,
  },
  form: {
    width: "100%",
    maxWidth: MaxContentWidth / 2,
  },
})
