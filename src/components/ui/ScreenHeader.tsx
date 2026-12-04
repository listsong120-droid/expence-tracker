import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  right?: React.ReactNode;
  large?: boolean;
}

export function ScreenHeader({ title, subtitle, onBack, showBack = true, right, large }: ScreenHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        {showBack ? (
          <IconButton
            name="arrow-left"
            accessibilityLabel="Go back"
            onPress={() => (onBack ? onBack() : router.back())}
            size={20}
            style={{ marginRight: spacing.sm }}
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <AppText variant={large ? 'display' : 'title'}>{title}</AppText>
          {subtitle ? (
            <AppText variant="caption" muted style={{ marginTop: 2 }} numberOfLines={2}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {right}
      </View>
      <View style={[styles.rule, { backgroundColor: colors.borderSoft }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: spacing.sm,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.md,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
  },
});
