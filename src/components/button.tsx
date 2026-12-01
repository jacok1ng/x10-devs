import { useState } from "react"
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native"

import { Radius, Spacing } from "@/constants/theme"
import { useTheme } from "@/hooks/use-theme"

import { ThemedText } from "./themed-text"

type ButtonVariant = "primary" | "secondary" | "ghost"
type ButtonSize = "sm" | "md"

type ButtonProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  title: string
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  onPress?: PressableProps["onPress"]
}

const sizeStyles = {
  sm: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  md: { paddingVertical: Spacing.three, paddingHorizontal: Spacing.four },
} satisfies Record<ButtonSize, ViewStyle>

export function Button({
  variant = "primary",
  size = "md",
  title,
  loading = false,
  disabled = false,
  style,
  onPress,
}: ButtonProps) {
  const theme = useTheme()
  const [focused, setFocused] = useState(false)
  const unavailable = disabled || loading
  const backgroundColor =
    variant === "primary"
      ? theme.accent
      : variant === "secondary"
        ? theme.surfaceSelected
        : "transparent"
  const foregroundColor =
    variant === "primary"
      ? theme.onAccent
      : variant === "secondary"
        ? theme.text
        : theme.accentBright

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        {
          alignItems: "center",
          backgroundColor,
          borderColor:
            (pressed || focused) && !unavailable
              ? variant === "primary" ? theme.onAccent : theme.text
              : "transparent",
          borderRadius: Radius.full,
          borderWidth: 2,
          justifyContent: "center",
          minHeight: size === "md" && variant === "primary" ? 56 : 48,
          opacity: unavailable ? 0.6 : 1,
          transform: [{ scale: pressed && !unavailable ? 0.98 : 1 }],
        },
        sizeStyles[size],
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foregroundColor} />
      ) : (
        <ThemedText type="label" style={{ color: foregroundColor, textAlign: "center" }}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  )
}
