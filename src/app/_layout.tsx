import { DarkTheme, Stack, ThemeProvider } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { useFonts } from "expo-font"
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
} from "@expo-google-fonts/hanken-grotesk"
import {
  Sora_600SemiBold,
  Sora_700Bold,
  Sora_800ExtraBold,
} from "@expo-google-fonts/sora"
import { useEffect } from "react"
import { Appearance } from "react-native"
import { StatusBar } from "expo-status-bar"

import { AnimatedSplashOverlay } from "@/components/animated-icon"
import { Colors, Fonts } from "@/constants/theme"
import { AuthProvider, useAuth } from "@/hooks/use-auth"

Appearance.setColorScheme("dark")
SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [Fonts.sora.semiBold]: Sora_600SemiBold,
    [Fonts.sora.bold]: Sora_700Bold,
    [Fonts.sora.extraBold]: Sora_800ExtraBold,
    [Fonts.hankenGrotesk.regular]: HankenGrotesk_400Regular,
    [Fonts.hankenGrotesk.medium]: HankenGrotesk_500Medium,
    [Fonts.hankenGrotesk.semiBold]: HankenGrotesk_600SemiBold,
  })

  useEffect(() => {
    if (fontError) {
      console.error("Failed to load local app fonts:", fontError)
    }
  }, [fontError])

  const colors = Colors.dark
  const theme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: colors.accent,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.secondary,
    },
  }

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <AnimatedSplashOverlay fontsLoaded={fontsLoaded} fontError={fontError} />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  )
}

function RootNavigator() {
  const { session, isLoading } = useAuth()

  // auth state hasn't resolved yet; AnimatedSplashOverlay covers the screen meanwhile
  if (isLoading) {
    return null
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>

      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  )
}
