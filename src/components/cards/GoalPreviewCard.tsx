import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { SavingsGoal } from '../../types';
import { formatDate } from '../../utils/date';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { ProgressBar } from '../ui/ProgressBar';
import { PressableScale } from '../ui/PressableScale';

export interface GoalPreviewCardProps {
  goal: SavingsGoal;
  masked: boolean;
  onPress: () => void;
}

export function GoalPreviewCard({ goal, masked, onPress }: GoalPreviewCardProps) {
  const { colors } = useTheme();
  const percentage = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

  return (
    <PressableScale onPress={onPress} haptic="tap" style={{ marginBottom: spacing.lg }}>
      <Card>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={[styles.iconWrap, { backgroundColor: `${goal.color}22` }]}>
              <Icon name={goal.icon} size={16} color={goal.color} />
            </View>
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <AppText variant="title" numberOfLines={1}>
                {goal.title}
              </AppText>
              <AppText variant="caption" muted>
                {goal.targetDate ? `Goal date ${formatDate(goal.targetDate)}` : 'No deadline set'}
              </AppText>
            </View>
          </View>
          <AppText variant="caption" weight="semibold" color={colors.accent} tabular>
            {Math.min(999, Math.round(percentage))}%
          </AppText>
        </View>

        <View style={styles.amounts}>
          <AppText variant="bodyLg" weight="bold" tabular>
            {formatCurrency(goal.currentAmount, goal.currency, { masked, decimals: 0 })}
          </AppText>
          <AppText variant="caption" muted tabular>
            of {formatCurrency(goal.targetAmount, goal.currency, { masked, decimals: 0 })}
          </AppText>
        </View>

        <ProgressBar value={percentage} color={goal.color} height={8} style={{ marginTop: spacing.xs }} />

        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          {remaining > 0
            ? `${formatCurrency(remaining, goal.currency, { masked, decimals: 0 })} to go`
            : 'Goal reached — well done!'}
        </AppText>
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
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amounts: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
});
