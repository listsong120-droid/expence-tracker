import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { BudgetWithProgress } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { budgetStatus } from '../../utils/period';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { ProgressBar } from '../ui/ProgressBar';

export interface BudgetCardProps {
  budget: BudgetWithProgress;
  masked: boolean;
  onPress: () => void;
}

export function BudgetCard({ budget, masked, onPress }: BudgetCardProps) {
  const { colors } = useTheme();
  const status = budgetStatus(budget.percentage);
  const tint =
    status.level === 'exceeded'
      ? colors.expense
      : status.level === 'almost' || status.level === 'approaching'
        ? colors.warning
        : budget.categoryColor ?? colors.accent;

  return (
    <PressableScale onPress={onPress} haptic="tap" style={{ marginBottom: spacing.sm }}>
      <Card>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
              <Icon name={budget.categoryIcon ?? 'gauge'} size={16} color={tint} />
            </View>
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <AppText variant="bodyLg" weight="semibold" numberOfLines={1}>
                {budget.name}
              </AppText>
              <AppText variant="caption" muted>
                {budget.categoryName ?? 'All categories'} · {budget.period}
              </AppText>
            </View>
          </View>
          <AppText variant="caption" weight="semibold" color={tint} tabular>
            {Math.min(999, Math.round(budget.percentage))}%
          </AppText>
        </View>

        <View style={styles.amountRow}>
          <AppText variant="bodyLg" weight="bold" tabular>
            {formatCurrency(budget.spent, budget.currency, { masked, decimals: 0 })}
          </AppText>
          <AppText variant="caption" muted tabular>
            of {formatCurrency(budget.amount, budget.currency, { masked, decimals: 0 })}
          </AppText>
        </View>

        <ProgressBar value={budget.percentage} color={tint} height={8} style={{ marginTop: spacing.xs }} />

        <View style={styles.footerRow}>
          <AppText variant="caption" muted>
            {budget.remaining >= 0
              ? `${formatCurrency(budget.remaining, budget.currency, { masked, decimals: 0 })} left`
              : `${formatCurrency(Math.abs(budget.remaining), budget.currency, { masked, decimals: 0 })} over`}
          </AppText>
          <AppText variant="caption" color={tint} weight="semibold">
            {status.label}
          </AppText>
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
});
