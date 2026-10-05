import { Text, type TextProps } from 'react-native';

import { Type, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextType = keyof typeof Type;

/** @deprecated old type names, mapped to their nearest new step — removed once every consumer migrates (Phase 7) */
type DeprecatedThemedTextType = 'subtitle' | 'small' | 'smallBold' | 'linkPrimary';

const DEPRECATED_TYPE_MAP: Record<DeprecatedThemedTextType, ThemedTextType> = {
  subtitle: 'title',
  small: 'subhead',
  smallBold: 'label',
  linkPrimary: 'link',
};

export type ThemedTextProps = TextProps & {
  type?: ThemedTextType | DeprecatedThemedTextType;
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'body', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const resolvedType = (DEPRECATED_TYPE_MAP as Record<string, ThemedTextType>)[type] ?? (type as ThemedTextType);

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        Type[resolvedType],
        resolvedType === 'link' && { color: theme.accent },
        style,
      ]}
      {...rest}
    />
  );
}
