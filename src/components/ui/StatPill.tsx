import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface StatPillProps {
  label: string;
  value: string;
  icon?: IconName;
  tint?: string;
  background?: string;
}

export function StatPill({ label, value, icon, tint, background }: StatPillProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: background ?? colors.surfaceAlt }]}>
      {icon ? <Icon name={icon} size={13} color={tint ?? colors.textMuted} /> : null}
      <AppText variant="caption" weight="semibold" color={tint ?? colors.textMuted} style={{ marginLeft: icon ? 5 : 0 }}>
        {value}
      </AppText>
      <AppText variant="micro" muted style={{ marginLeft: 6, opacity: 0.8 }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
});
