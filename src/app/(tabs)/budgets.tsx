import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { Screen } from '../../components/ui/Screen';
import { BudgetCard } from '../../components/cards/BudgetCard';
import { TAB_BAR_HEIGHT } from '../../components/navigation/TabBar';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency } from '../../utils/currency';
import { ProgressBar } from '../../components/ui/ProgressBar';

export default function BudgetsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const preferences = useAppStore((state) => state.preferences);
  const budgets = useAppStore((state) => state.budgets);
  const currency = preferences.currency;
  const masked = preferences.hideBalances;

  const monthly = budgets.filter((budget) => budget.period === 'monthly');
  const weekly = budgets.filter((budget) => budget.period === 'weekly');
  const totalLimit = budgets.reduce((sum, budget) => sum + budget.amount, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const remaining = totalLimit - totalSpent;
  const percentage = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
  const tint = percentage >= 100 ? colors.expense : percentage >= 80 ? colors.warning : colors.accent;

  return (
    <Screen
      scroll
      contentContainerStyle={{ paddingTop: spacing.sm }}
      bottomInset={TAB_BAR_HEIGHT + insets.bottom + 100}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <AppText variant="display">Budgets</AppText>
          <AppText variant="caption" muted style={{ marginTop: 2 }}>
            Spending guardrails, updated live
          </AppText>
        </View>
        <IconButton name="plus" accessibilityLabel="Create budget" onPress={() => router.push('/budget-form')} />
      </View>

      <Card style={{ marginBottom: spacing.lg }}>
        <AppText variant="caption" muted uppercase>
          Total budget
        </AppText>
        <AppText variant="display" tabular style={{ marginTop: 4 }}>
          {formatCurrency(totalLimit, currency, { masked, decimals: 0 })}
        </AppText>

        <View style={styles.summaryRow}>
          <View>
            <AppText variant="micro" muted uppercase>
              Spent
            </AppText>
            <AppText variant="bodyLg" weight="semibold" tabular>
              {formatCurrency(totalSpent, currency, { masked, decimals: 0 })}
            </AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <AppText variant="micro" muted uppercase>
              Remaining
            </AppText>
            <AppText variant="bodyLg" weight="semibold" tabular color={remaining < 0 ? colors.expense : colors.income}>
              {formatCurrency(remaining, currency, { masked, decimals: 0 })}
            </AppText>
          </View>
        </View>

        <ProgressBar value={percentage} color={tint} height={9} style={{ marginTop: spacing.sm }} />
        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          {totalLimit > 0
            ? `${Math.round(percentage)}% of your combined budget used`
            : 'Create a budget to start tracking utilisation'}
        </AppText>
      </Card>

      {budgets.length === 0 ? (
        <Card>
          <EmptyState
            icon="gauge"
            title="No budgets yet"
            description="Set a monthly or weekly limit — overall or for a single category — and Spendly will warn you before you overspend."
            actionLabel="Create a budget"
            onAction={() => router.push('/budget-form')}
          />
        </Card>
      ) : (
        <>
          {monthly.length > 0 ? (
            <>
              <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
                Monthly
              </AppText>
              {monthly.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  masked={masked}
                  onPress={() => router.push({ pathname: '/budget-form', params: { id: budget.id } })}
                />
              ))}
            </>
          ) : null}

          {weekly.length > 0 ? (
            <>
              <AppText variant="caption" muted uppercase style={{ marginVertical: spacing.xs }}>
                Weekly
              </AppText>
              {weekly.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  masked={masked}
                  onPress={() => router.push({ pathname: '/budget-form', params: { id: budget.id } })}
                />
              ))}
            </>
          ) : null}
        </>
      )}

      <AppText variant="caption" muted style={{ marginTop: spacing.md, textAlign: 'center' }}>
        Transfers between accounts never count towards budgets.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
});
