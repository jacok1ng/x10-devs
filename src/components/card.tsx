import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = {
  children: ReactNode;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, elevated = false, style }: CardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderCurve: 'continuous',
          borderRadius: Radius.md,
          boxShadow: elevated ? Shadow.raised : undefined,
          gap: Spacing.three,
          padding: Spacing.four,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}