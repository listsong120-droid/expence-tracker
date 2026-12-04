import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
}

export function Chip({ label, selected, onPress, color, icon, style, size = 'md' }: ChipProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.accent;

  return (
    <PressableScale
      onPress={onPress ?? (() => {})}
      haptic="select"
      disabled={!onPress}
      style={[
        styles.base,
        {
          backgroundColor: selected ? accent : colors.surfaceAlt,
          borderColor: selected ? accent : colors.border,
          paddingVertical: size === 'sm' ? 6 : 9,
          paddingHorizontal: size === 'sm' ? spacing.sm : spacing.md,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {icon}
      <AppText
        variant="caption"
        weight="semibold"
        color={selected ? colors.onAccent : colors.textMuted}
        style={icon ? { marginLeft: 6 } : undefined}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
