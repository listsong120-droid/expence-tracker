import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { radii, shadow, softShadow, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  raised?: boolean;
  tone?: 'surface' | 'alt';
  radius?: number;
}

export function Card({
  children,
  style,
  padding = spacing.lg,
  raised = false,
  tone = 'surface',
  radius = radii.xl,
  ...rest
}: CardProps) {
  const { colors, isDark } = useTheme();
  return (
    <View
      {...rest}
      style={[
        styles.base,
        {
          backgroundColor: tone === 'surface' ? colors.surface : colors.surfaceAlt,
          borderRadius: radius,
          padding,
          borderColor: isDark ? colors.border : 'transparent',
        },
        raised ? (isDark ? shadow : softShadow) : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
