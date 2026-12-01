import "@/global.css"

import { Platform } from "react-native"

const darkColors = {
  background: "#10141a",
  surfaceLowest: "#0a0e14",
  surfaceLow: "#181c22",
  surface: "#1c2026",
  surfaceHigh: "#262a31",
  surfaceSelected: "#262a31",
  surfaceHighest: "#31353c",
  border: "#5b4039",
  outline: "#ab8980",
  text: "#dfe2eb",
  textSecondary: "#e4beb4",
  error: "#ffb4ab",
  errorContainer: "#93000a",
  success: "#abd600",
  accent: "#ff5722",
  accentBright: "#ffb5a0",
  onAccent: "#541200",
  secondary: "#00e3fd",
  secondaryBright: "#bdf4ff",
  tertiary: "#abd600",
  progress: "#00e3fd",
} as const

export const Colors = {
  light: darkColors,
  dark: darkColors,
} as const

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark

export const Fonts = {
  sora: {
    semiBold: "Sora_600SemiBold",
    bold: "Sora_700Bold",
    extraBold: "Sora_800ExtraBold",
  },
  hankenGrotesk: {
    regular: "HankenGrotesk_400Regular",
    medium: "HankenGrotesk_500Medium",
    semiBold: "HankenGrotesk_600SemiBold",
  },
} as const

export const Type = {
  largeTitle: {
    fontFamily: Fonts.sora.bold,
    fontSize: 32,
    lineHeight: 38,
  },
  title: {
    fontFamily: Fonts.sora.semiBold,
    fontSize: 24,
    lineHeight: 30,
  },
  headline: {
    fontFamily: Fonts.sora.semiBold,
    fontSize: 18,
    lineHeight: 24,
  },
  body: {
    fontFamily: Fonts.hankenGrotesk.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  bodyLarge: {
    fontFamily: Fonts.hankenGrotesk.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  label: {
    fontFamily: Fonts.sora.semiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.48,
  },
  subhead: {
    fontFamily: Fonts.hankenGrotesk.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: Fonts.sora.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
  },
  labelSmall: {
    fontFamily: Fonts.sora.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
  },
  metric: {
    fontFamily: Fonts.sora.bold,
    fontSize: 28,
    lineHeight: 32,
  },
  metricLarge: {
    fontFamily: Fonts.sora.bold,
    fontSize: 48,
    lineHeight: 48,
  },
  link: {
    fontFamily: Fonts.hankenGrotesk.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.dark.accentBright,
  },
} as const

export const Radius = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 9999,
} as const

export const Shadow = {
  card: "0 1px 2px rgba(27, 34, 37, 0.08)",
  raised: "0 4px 12px rgba(27, 34, 37, 0.14)",
} as const

export const Motion = {
  fast: 150,
  base: 250,
  slow: 400,
} as const

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 32,
} as const

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0
export const MaxContentWidth = 800
