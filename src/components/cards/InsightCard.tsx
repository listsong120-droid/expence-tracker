import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Insight } from '../../types';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';

export function InsightCard({ insight }: { insight: Insight }) {
  const { colors } = useTheme();
  const tint =
    insight.tone === 'positive'
      ? colors.income
      : insight.tone === 'negative'
        ? colors.expense
        : insight.tone === 'warning'
          ? colors.warning
          : colors.secondary;

  return (
    <Card padding={spacing.md} style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
          <Icon name={insight.icon} size={16} color={tint} />
        </View>
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <AppText variant="label" weight="semibold" numberOfLines={2}>
            {insight.title}
          </AppText>
          <AppText variant="caption" muted style={{ marginTop: 2 }}>
            {insight.detail}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
    borderRadius: radii.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
