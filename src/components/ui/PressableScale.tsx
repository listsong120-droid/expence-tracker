import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useMotion } from '../../hooks/useMotion';
import { haptics } from '../../services/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends PressableProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: 'none' | 'tap' | 'press' | 'select' | 'success';
  scaleTo?: number;
  disabledOpacity?: number;
}

export function PressableScale({
  children,
  style,
  haptic = 'tap',
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const { reduced } = useMotion();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        scale.set(reduced ? 1 : withSpring(scaleTo, { damping: 18, stiffness: 280 }));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(reduced ? 1 : withSpring(1, { damping: 16, stiffness: 220 }));
        onPressOut?.(event);
      }}
      onPress={(event) => {
        if (haptic !== 'none') haptics[haptic]();
        onPress?.(event);
      }}
      style={[style, animatedStyle, disabled ? { opacity: 0.5 } : null]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Fade the wrapper in whenever it mounts — used for card entrances. */
export function PressableFade({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useSharedValue(0);
  const { fast } = useMotion();
  React.useEffect(() => {
    opacity.value = withTiming(1, { duration: fast });
  }, [fast, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
