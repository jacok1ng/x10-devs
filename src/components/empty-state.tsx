import { SymbolView } from "expo-symbols"
import type { ComponentProps } from "react"
import { View } from "react-native"

import { Radius, Spacing } from "@/constants/theme"
import { useTheme } from "@/hooks/use-theme"

import { ThemedText } from "./themed-text"

type EmptyStateProps = {
  icon: ComponentProps<typeof SymbolView>["name"]
  title: string
  description?: string
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  const theme = useTheme()

  return (
    <View style={{ alignItems: "center", gap: Spacing.two }}>
      <View style={{ backgroundColor: theme.surfaceHigh, borderRadius: Radius.full, padding: Spacing.three }}>
        <SymbolView name={icon} size={32} tintColor={theme.accentBright} />
      </View>
      <ThemedText type="headline" style={{ textAlign: "center" }}>
        {title}
      </ThemedText>
      {description ? (
        <ThemedText
          type="subhead"
          themeColor="textSecondary"
          style={{ textAlign: "center" }}
        >
          {description}
        </ThemedText>
      ) : null}
    </View>
  )
}
