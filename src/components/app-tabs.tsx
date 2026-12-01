import { NativeTabs } from "expo-router/unstable-native-tabs"

import { Colors, Fonts } from "@/constants/theme"

export default function AppTabs() {
  const colors = Colors.dark

  return (
    <NativeTabs
      backgroundColor={colors.surface}
      indicatorColor={colors.surfaceSelected}
      iconColor={{ default: colors.textSecondary, selected: colors.accent }}
      labelStyle={{
        default: { color: colors.textSecondary, fontFamily: Fonts.sora.semiBold },
        selected: { color: colors.accent, fontFamily: Fonts.sora.semiBold },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.circle" md="person" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="calendar">
        <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="event" />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
