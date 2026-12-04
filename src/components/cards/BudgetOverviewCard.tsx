import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { budgetStatus } from '../../utils/period';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';
import { ProgressBar } from '../ui/ProgressBar';

export interface BudgetOverviewCardProps {
  limit: number;
  spent: number;
  currency: string;
  masked: boolean;
  onPress?: () => void;
}

export function BudgetOverviewCard({ limit, spent, currency, masked, onPress }: BudgetOverviewCardProps) {
  const { colors } = useTheme();
  const remaining = Math.max(0, limit - spent);
  const percentage = limit > 0 ? (spent / limit) * 100 : 0;
  const status = budgetStatus(percentage);
  const tint =
    status.level === 'exceeded'
      ? colors.expense
      : status.level === 'almost' || status.level === 'approaching'
        ? colors.warning
        : colors.accent;

  const content = (
    <Card style={{ marginBottom: onPress ? 0 : spacing.lg }}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
            <Icon name="gauge" size={16} color={tint} />
          </View>
          <View style={{ marginLeft: spacing.sm }}>
            <AppText variant="title">Budget</AppText>
            <AppText variant="caption" muted>
              {limit > 0 ? `${status.label} · ${Math.round(percentage)}% used` : 'No budget set yet'}
            </AppText>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: `${tint}1F` }]}>
          <AppText variant="micro" weight="semibold" color={tint}>
            {limit > 0 ? `${Math.min(999, Math.round(percentage))}%` : '—'}
          </AppText>
        </View>
      </View>

      <View style={styles.amounts}>
        <View>
          <AppText variant="micro" muted uppercase>
            Spent
          </AppText>
          <AppText variant="bodyLg" weight="bold" tabular style={{ marginTop: 2 }}>
            {formatCurrency(spent, currency, { masked, decimals: 0 })}
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="micro" muted uppercase>
            Remaining
          </AppText>
          <AppText variant="bodyLg" weight="bold" tabular color={tint} style={{ marginTop: 2 }}>
            {formatCurrency(remaining, currency, { masked, decimals: 0 })}
          </AppText>
        </View>
      </View>

      <ProgressBar value={percentage} color={tint} height={9} style={{ marginTop: spacing.sm }} />

      <View style={styles.footer}>
        <AppText variant="caption" muted>
          of {formatCurrency(limit, currency, { masked, decimals: 0 })} limit
        </AppText>
        {status.level !== 'healthy' ? (
          <View style={styles.warningRow}>
            <Icon name="alert" size={12} color={tint} />
            <AppText variant="caption" color={tint} weight="semibold" style={{ marginLeft: 4 }}>
              {status.label}
            </AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );

  if (!onPress) return <View style={{ marginBottom: spacing.lg }}>{content}</View>;

  return (
    <PressableScale onPress={onPress} haptic="tap" style={{ marginBottom: spacing.lg }}>
      {content}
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
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  amounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
