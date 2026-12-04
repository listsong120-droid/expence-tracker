import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  haptic?: 'none' | 'tap' | 'press' | 'select' | 'success';
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  loading,
  fullWidth,
  style,
  haptic = 'press',
}: ButtonProps) {
  const { colors } = useTheme();

  const palette: Record<ButtonVariant, { background: string; text: string; border?: string }> = {
    primary: { background: colors.accent, text: colors.onAccent },
    secondary: { background: colors.surfaceAlt, text: colors.text, border: colors.border },
    ghost: { background: 'transparent', text: colors.textMuted },
    danger: { background: colors.expenseSoft, text: colors.expense },
    soft: { background: colors.accentSoft, text: colors.accent },
  };

  const heights = { sm: 40, md: 50, lg: 56 } as const;
  const tones = palette[variant];

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic={haptic}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.base,
        {
          height: heights[size],
          backgroundColor: tones.background,
          borderColor: tones.border ?? 'transparent',
          borderWidth: tones.border ? StyleSheet.hairlineWidth : 0,
          paddingHorizontal: size === 'sm' ? spacing.md : spacing.xl,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tones.text} />
      ) : (
        <View style={styles.content}>
          {icon}
          <AppText
            variant={size === 'sm' ? 'label' : 'bodyLg'}
            weight="semibold"
            color={tones.text}
            numberOfLines={1}
            style={icon ? { marginLeft: spacing.xs } : undefined}
          >
            {label}
          </AppText>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
