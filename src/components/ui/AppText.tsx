import React from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';
import { fontSize, fontFamily, lineHeight } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export type TextVariant =
  | 'hero'
  | 'display'
  | 'heading'
  | 'title'
  | 'bodyLg'
  | 'body'
  | 'label'
  | 'caption'
  | 'micro';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  weight?: keyof typeof fontFamily;
  color?: string;
  muted?: boolean;
  align?: 'left' | 'center' | 'right';
  tabular?: boolean;
  uppercase?: boolean;
}

const variantStyles: Record<TextVariant, { fontSize: number; lineHeight: number; weight: keyof typeof fontFamily }> = {
  hero: { fontSize: fontSize.hero, lineHeight: lineHeight.hero, weight: 'bold' },
  display: { fontSize: fontSize.display, lineHeight: lineHeight.display, weight: 'bold' },
  heading: { fontSize: fontSize.heading, lineHeight: lineHeight.heading, weight: 'bold' },
  title: { fontSize: fontSize.title, lineHeight: lineHeight.title, weight: 'semibold' },
  bodyLg: { fontSize: fontSize.bodyLg, lineHeight: lineHeight.body, weight: 'regular' },
  body: { fontSize: fontSize.body, lineHeight: lineHeight.body, weight: 'regular' },
  label: { fontSize: fontSize.label, lineHeight: lineHeight.label, weight: 'medium' },
  caption: { fontSize: fontSize.caption, lineHeight: lineHeight.caption, weight: 'medium' },
  micro: { fontSize: fontSize.micro, lineHeight: 14, weight: 'semibold' },
};

export function AppText({
  variant = 'body',
  weight,
  color,
  muted,
  align,
  tabular,
  uppercase,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { colors } = useTheme();
  const preset = variantStyles[variant];

  return (
    <Text
      {...rest}
      style={[
        styles.base,
        {
          fontSize: preset.fontSize,
          lineHeight: preset.lineHeight,
          fontFamily: fontFamily[weight ?? preset.weight],
          color: color ?? (muted ? colors.textMuted : colors.text),
          textAlign: align,
        },
        tabular && styles.tabular,
        uppercase && styles.uppercase,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  uppercase: {
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
});
