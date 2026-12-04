import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';
import { Icon, type IconName } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export interface OptionRowProps {
  icon: IconName;
  title: string;
  description?: string;
  value?: string;
  onPress: () => void;
  right?: React.ReactNode;
  destructive?: boolean;
}

export function OptionRow({ icon, title, description, value, onPress, right, destructive }: OptionRowProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      haptic="tap"
      style={[styles.row, { borderBottomColor: colors.borderSoft }]}
      accessibilityRole="button"
    >
      <View style={[styles.iconWrap, { backgroundColor: destructive ? colors.expenseSoft : colors.surfaceAlt }]}>
        <Icon name={icon} size={16} color={destructive ? colors.expense : colors.textMuted} />
      </View>
      <View style={{ flex: 1, marginLeft: spacing.sm }}>
        <AppText variant="body" weight="medium" color={destructive ? colors.expense : colors.text}>
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" muted numberOfLines={1} style={{ marginTop: 1 }}>
            {description}
          </AppText>
        ) : null}
      </View>
      {right}
      {value ? (
        <AppText variant="caption" muted numberOfLines={1} style={{ maxWidth: 120 }}>
          {value}
        </AppText>
      ) : null}
      {!right ? (
        <View style={{ marginLeft: spacing.xs }}>
          <Icon name="chevron-right" size={16} color={colors.textFaint} />
        </View>
      ) : null}
    </PressableScale>
  );
}

export interface ToggleRowProps {
  icon: IconName;
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export function ToggleRow({ icon, title, description, value, onValueChange }: ToggleRowProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSoft }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.surfaceAlt }]}>
        <Icon name={icon} size={16} color={colors.textMuted} />
      </View>
      <View style={{ flex: 1, marginLeft: spacing.sm }}>
        <AppText variant="body" weight="medium">
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" muted style={{ marginTop: 1 }}>
            {description}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.accent, false: colors.surfaceAlt }}
        thumbColor={value ? colors.onAccent : colors.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
