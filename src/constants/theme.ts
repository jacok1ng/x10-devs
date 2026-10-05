/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    background: '#F8F6F2',
    surface: '#FFFFFF',
    surfaceSelected: '#EFEBE5',
    border: '#E1DBD2',
    text: '#242629',
    textSecondary: '#686C70',
    error: '#D1433A',
    accent: '#FF5C39',
    onAccent: '#FFFFFF',
    progress: '#0F8A72',
    /** @deprecated use `surface` — removed once every consumer migrates (Phase 7) */
    backgroundElement: '#FFFFFF',
    /** @deprecated use `surfaceSelected` — removed once every consumer migrates (Phase 7) */
    backgroundSelected: '#EFEBE5',
  },
  dark: {
    background: '#171B1D',
    surface: '#22282A',
    surfaceSelected: '#2B3335',
    border: '#394244',
    text: '#F2F0EA',
    textSecondary: '#A6ADAC',
    error: '#FF6B5E',
    accent: '#FF7452',
    onAccent: '#FFFFFF',
    progress: '#27A98B',
    /** @deprecated use `surface` — removed once every consumer migrates (Phase 7) */
    backgroundElement: '#22282A',
    /** @deprecated use `surfaceSelected` — removed once every consumer migrates (Phase 7) */
    backgroundSelected: '#2B3335',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: 700 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: 700 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: 600 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: 400 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: 600 },
  subhead: { fontSize: 14, lineHeight: 20, fontWeight: 500 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: 500 },
  link: { fontSize: 15, lineHeight: 20, fontWeight: 600, color: Colors.light.accent },
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 20,
  full: 9999,
} as const;

export const Shadow = {
  card: '0 1px 2px rgba(27, 34, 37, 0.08)',
  raised: '0 4px 12px rgba(27, 34, 37, 0.14)',
} as const;

export const Motion = {
  fast: 150,
  base: 250,
  slow: 400,
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
