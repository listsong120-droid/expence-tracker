import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { radii, spacing } from '../../constants/theme';
import { useMotion } from '../../hooks/useMotion';
import { useTheme } from '../../hooks/useTheme';
import { haptics } from '../../services/haptics';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const { fast } = useMotion();
  const [width, setWidth] = useState(0);
  const offset = useSharedValue(0);
  const activeIndex = Math.max(0, options.findIndex((option) => option.value === value));

  const innerWidth = Math.max(0, width - 8);
  const segmentWidth = options.length > 0 ? innerWidth / options.length : 0;

  React.useEffect(() => {
    if (segmentWidth === 0) return;
    offset.value = withTiming(activeIndex * segmentWidth, { duration: fast });
  }, [activeIndex, segmentWidth, fast, offset]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    width: segmentWidth,
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[styles.container, { backgroundColor: colors.surfaceAlt }, style]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            styles.indicator,
            { backgroundColor: colors.surface, borderColor: colors.border },
            indicatorStyle,
          ]}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            haptic="none"
            onPress={() => {
              haptics.select();
              onChange(option.value);
            }}
            style={styles.segment}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <AppText
              variant="caption"
              weight="semibold"
              color={selected ? colors.text : colors.textMuted}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    padding: 4,
    position: 'relative',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    zIndex: 1,
  },
  indicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
