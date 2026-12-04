import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radii, shadow } from '../../constants/theme';
import { useMotion } from '../../hooks/useMotion';
import { useTheme } from '../../hooks/useTheme';
import { haptics } from '../../services/haptics';
import { Icon } from '../ui/Icon';
import { TAB_BAR_HEIGHT } from './TabBar';

export interface FloatingActionButtonProps {
  onPress: () => void;
  expanded?: boolean;
}

export function FloatingActionButton({ onPress, expanded }: FloatingActionButtonProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { spring, reduced } = useMotion();
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = reduced ? Number(expanded) : withTiming(expanded ? 1 : 0, { duration: 200 });
  }, [expanded, reduced, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotation.value * 45}deg` }],
  }));

  return (
    <Animated.View
      style={[
        styles.wrapper,
        shadow,
        animatedStyle,
        { bottom: TAB_BAR_HEIGHT + insets.bottom + 18, backgroundColor: colors.accent },
      ]}
    >
      <Pressable
        onPress={() => {
          haptics.press();
          onPress();
        }}
        onPressIn={() => {
          scale.set(reduced ? 1 : withSpring(0.92, spring));
        }}
        onPressOut={() => {
          scale.set(reduced ? 1 : withSpring(1, spring));
        }}
        accessibilityRole="button"
        accessibilityLabel="Add a transaction"
        style={styles.button}
      >
        <Icon name="plus" size={26} color={colors.onAccent} strokeWidth={2.4} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 20,
    width: 58,
    height: 58,
    borderRadius: radii.pill,
    zIndex: 20,
  },
  button: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
});
