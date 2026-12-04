import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Sheet } from '../../components/ui/Sheet';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { GoalContribution, SavingsGoal } from '../../types';
import {
  addContribution,
  deleteGoal,
  listContributions,
} from '../../database/repositories/goals';
import { formatCurrency, parseAmount } from '../../utils/currency';
import { formatDate } from '../../utils/date';
import { haptics } from '../../services/haptics';

export default function GoalsScreen() {
  const { colors } = useTheme();
  const goals = useAppStore((state) => state.goals);
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);
  const masked = preferences.hideBalances;

  const [selected, setSelected] = useState<SavingsGoal | null>(null);
  const [contributions, setContributions] = useState<GoalContribution[]>([]);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selected) return;
    listContributions(selected.id).then(setContributions);
  }, [selected, goals]);

  const contribute = async (direction: 1 | -1) => {
    if (!selected) return;
    const parsed = parseAmount(amount);
    if (!parsed || parsed <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    try {
      await addContribution(
        selected.id,
        direction * parsed,
        direction > 0 ? 'Manual contribution' : 'Withdrawal',
      );
      await reload();
      const refreshed = useAppStore.getState().goals.find((goal) => goal.id === selected.id);
      if (refreshed) setSelected(refreshed);
      setAmount('');
      setError(null);
      haptics.success();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the goal.');
    }
  };

  const remove = () => {
    if (!selected) return;
    Alert.alert('Delete goal?', 'Contributions recorded against it will also be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteGoal(selected.id);
          await reload();
          setSelected(null);
          haptics.warning();
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <ScreenHeader
        title="Savings goals"
        subtitle="Money with a purpose and a deadline"
        right={<IconButton name="plus" accessibilityLabel="Add goal" onPress={() => router.push('/goals/add')} />}
      />

      {goals.length === 0 ? (
        <Card>
          <EmptyState
            icon="target"
            title="No goals yet"
            description="Set a target — an emergency fund, a trip, a new laptop — and track every contribution."
            actionLabel="Create a goal"
            onAction={() => router.push('/goals/add')}
          />
        </Card>
      ) : (
        goals.map((goal) => {
          const percentage = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
          return (
            <Card key={goal.id} style={{ marginBottom: spacing.sm }}>
              <View style={styles.goalHeader}>
                <View style={[styles.iconWrap, { backgroundColor: `${goal.color}22` }]}>
                  <Icon name={goal.icon} size={18} color={goal.color} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <AppText variant="bodyLg" weight="semibold" numberOfLines={1}>
                    {goal.title}
                  </AppText>
                  <AppText variant="caption" muted>
                    {goal.targetDate ? `Target ${formatDate(goal.targetDate)}` : 'No deadline'}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semibold" color={goal.color} tabular>
                  {Math.round(percentage)}%
                </AppText>
              </View>

              <View style={styles.amountRow}>
                <AppText variant="title" weight="bold" tabular>
                  {formatCurrency(goal.currentAmount, goal.currency, { masked, decimals: 0 })}
                </AppText>
                <AppText variant="caption" muted tabular>
                  of {formatCurrency(goal.targetAmount, goal.currency, { masked, decimals: 0 })}
                </AppText>
              </View>

              <ProgressBar value={percentage} color={goal.color} height={8} style={{ marginTop: spacing.xs }} />

              <View style={styles.actionsRow}>
                <Button label="Add money" size="sm" variant="soft" onPress={() => setSelected(goal)} />
                <Button
                  label="Edit"
                  size="sm"
                  variant="ghost"
                  onPress={() => router.push({ pathname: '/goals/add', params: { id: goal.id } })}
                />
              </View>
            </Card>
          );
        })
      )}

      <Sheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.title ?? 'Goal'}
        subtitle={selected ? `${formatCurrency(selected.currentAmount, selected.currency)} saved` : undefined}
      >
        {selected ? (
          <View>
            <ProgressBar
              value={selected.targetAmount > 0 ? (selected.currentAmount / selected.targetAmount) * 100 : 0}
              color={selected.color}
              height={9}
            />

            <Input
              label="Amount"
              value={amount}
              onChangeText={(text) => setAmount(text.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              placeholder="0"
              containerStyle={{ marginTop: spacing.md }}
              error={error}
            />

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <Button label="Add" onPress={() => contribute(1)} style={{ flex: 1 }} />
              <Button label="Withdraw" variant="secondary" onPress={() => contribute(-1)} style={{ flex: 1 }} />
            </View>

            <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
              Recent contributions
            </AppText>
            {contributions.length === 0 ? (
              <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
                No contributions recorded yet.
              </AppText>
            ) : (
              contributions.slice(0, 6).map((entry) => (
                <View key={entry.id} style={styles.contributionRow}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" numberOfLines={1}>
                      {entry.note || 'Contribution'}
                    </AppText>
                    <AppText variant="micro" muted>
                      {formatDate(entry.date)}
                    </AppText>
                  </View>
                  <AppText
                    variant="caption"
                    weight="semibold"
                    tabular
                    color={entry.amount >= 0 ? colors.income : colors.expense}
                  >
                    {formatCurrency(entry.amount, selected.currency, { signed: entry.amount > 0 })}
                  </AppText>
                </View>
              ))
            )}

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
              <Button
                label="Edit goal"
                variant="secondary"
                onPress={() => {
                  setSelected(null);
                  router.push({ pathname: '/goals/add', params: { id: selected.id } });
                }}
                style={{ flex: 1 }}
              />
              <Button label="Delete" variant="danger" onPress={remove} style={{ flex: 1 }} />
            </View>
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 38,
    height: 38,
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
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  contributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
});
