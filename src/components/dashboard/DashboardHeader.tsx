import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { formatFullDate } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';
import { PressableScale } from '../ui/PressableScale';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export interface DashboardHeaderProps {
  name?: string;
  initials: string;
  hasUnread?: boolean;
}

export function DashboardHeader({ name, initials, hasUnread }: DashboardHeaderProps) {
  const { colors } = useTheme();
  const displayName = name?.trim();

  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <AppText variant="caption" muted>
          {formatFullDate()}
        </AppText>
        <AppText variant="heading" style={{ marginTop: 2 }} numberOfLines={1}>
          {greeting()}
          {displayName ? `, ${displayName.split(' ')[0]}` : ''}
        </AppText>
      </View>

      <IconButton
        name="bell"
        accessibilityLabel="Notifications"
        onPress={() => router.push('/settings/notifications')}
        style={{ marginRight: spacing.xs }}
      />
      {hasUnread ? (
        <View style={[styles.dot, { backgroundColor: colors.expense, borderColor: colors.background }]} />
      ) : null}

      <PressableScale
        onPress={() => router.push('/(tabs)/profile')}
        haptic="tap"
        accessibilityLabel="Open profile"
        style={[styles.avatar, { backgroundColor: colors.secondarySoft, borderColor: colors.border }]}
      >
        <AppText variant="label" weight="bold" color={colors.secondary}>
          {initials}
        </AppText>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    position: 'absolute',
    top: 24,
    right: 58,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    zIndex: 2,
  },
});
