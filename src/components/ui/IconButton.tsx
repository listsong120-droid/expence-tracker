import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { haptics } from '../../services/haptics';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

export interface IconButtonProps {
  name: IconName;
  onPress: () => void;
  size?: number;
  backgroundColor?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  bordered?: boolean;
}

export function IconButton({
  name,
  onPress,
  size = 18,
  backgroundColor,
  color,
  style,
  accessibilityLabel,
  bordered,
}: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      haptic="none"
      style={[
        styles.base,
        {
          backgroundColor: backgroundColor ?? colors.surfaceAlt,
          borderColor: colors.border,
          borderWidth: bordered ? StyleSheet.hairlineWidth : 0,
        },
        style,
      ]}
    >
      <Icon name={name} size={size} color={color ?? colors.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
