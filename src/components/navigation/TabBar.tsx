import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radii, spacing } from '../../constants/theme';
import { useMotion } from '../../hooks/useMotion';
import { useTheme } from '../../hooks/useTheme';
import { haptics } from '../../services/haptics';
import { AppText } from '../ui/AppText';
import { Icon, type IconName } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export type TabBarProps = Pick<BottomTabBarProps, 'state' | 'emitter' | 'navigateToTab'>;

const TAB_META: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Home', icon: 'home' },
  transactions: { label: 'Activity', icon: 'list' },
  statistics: { label: 'Insights', icon: 'chart-column' },
  budgets: { label: 'Budgets', icon: 'gauge' },
  profile: { label: 'Profile', icon: 'user' },
};

export const TAB_BAR_HEIGHT = 66;

export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { spring, reduced } = useMotion();
  const [width, setWidth] = useState(0);
  const translate = useSharedValue(0);

  const itemWidth = width > 0 ? width / state.routes.length : 0;

  React.useEffect(() => {
    if (itemWidth === 0) return;
    translate.value = reduced ? state.index * itemWidth : withSpring(state.index * itemWidth, spring);
  }, [state.index, itemWidth, translate, reduced, spring]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translate.value }],
    width: itemWidth,
  }));

  const handleLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderSoft,
          paddingBottom: Math.max(insets.bottom, spacing.xs),
        },
      ]}
    >
      <View style={styles.bar} onLayout={handleLayout}>
        {itemWidth > 0 ? (
          <Animated.View
            style={[styles.indicator, { backgroundColor: colors.accentSoft }, indicatorStyle]}
            pointerEvents="none"
          />
        ) : null}

        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name] ?? { label: route.name, icon: 'grid' as IconName };
          const focused = state.index === index;

          return (
            <PressableScale
              key={route.key}
              haptic="none"
              onPress={() => {
                haptics.tap();
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigateToTab(route.key);
                }
              }}
              style={styles.item}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={meta.label}
            >
              <Icon
                name={meta.icon}
                size={20}
                color={focused ? colors.accent : colors.textFaint}
                strokeWidth={focused ? 2.2 : 1.8}
              />
              <AppText
                variant="micro"
                weight={focused ? 'semibold' : 'medium'}
                color={focused ? colors.accent : colors.textFaint}
                style={{ marginTop: 3 }}
              >
                {meta.label}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.xs,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: TAB_BAR_HEIGHT - 12,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    borderRadius: radii.md,
    marginHorizontal: 6,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
});
