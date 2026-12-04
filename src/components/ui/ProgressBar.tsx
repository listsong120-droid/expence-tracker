import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { radii } from '../../constants/theme';
import { useMotion } from '../../hooks/useMotion';
import { useTheme } from '../../hooks/useTheme';

export interface ProgressBarProps {
  value: number; // 0 - 100 (values above 100 clamp visually)
  color?: string;
  trackColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({ value, color, trackColor, height = 8, style }: ProgressBarProps) {
  const { colors } = useTheme();
  const { base } = useMotion();
  const progress = useSharedValue(0);
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  useEffect(() => {
    progress.value = withTiming(clamped, { duration: base });
  }, [clamped, base, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

  return (
    <View
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: trackColor ?? colors.surfaceAlt },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          { borderRadius: height / 2, backgroundColor: color ?? colors.accent },
          animatedStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
