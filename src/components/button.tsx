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
        : theme.accent

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: "center",
          backgroundColor,
          borderCurve: "continuous",
          borderRadius: Radius.md,
          justifyContent: "center",
          opacity: unavailable ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !unavailable ? 0.98 : 1 }],
        },
        sizeStyles[size],
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foregroundColor} />
      ) : (
        <ThemedText type="label" style={{ color: foregroundColor }}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  )
}
