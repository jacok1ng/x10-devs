import { useState } from 'react';
import {
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  style?: StyleProp<TextStyle>;
};

export function TextField({
  label,
  error,
  hint,
  multiline = false,
  style,
  accessibilityLabel,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? theme.error : focused ? theme.accentBright : theme.outline;

  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="label">{label}</ThemedText>
      <TextInput
        {...inputProps}
        accessibilityLabel={accessibilityLabel ?? label}
        multiline={multiline}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        placeholderTextColor={theme.textSecondary}
        style={[
          {
            ...Type.bodyLarge,
            backgroundColor: theme.surfaceHigh,
            borderColor,
            borderCurve: 'continuous',
            borderRadius: Radius.lg,
            borderWidth: focused ? 2 : 1,
            color: theme.text,
            minHeight: multiline ? 112 : 48,
            paddingHorizontal: Spacing.three,
            paddingVertical: Spacing.two,
            textAlignVertical: multiline ? 'top' : undefined,
          },
          style,
        ]}
      />
      {error ? (
        <ThemedText type="subhead" themeColor="error" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText type="subhead" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}