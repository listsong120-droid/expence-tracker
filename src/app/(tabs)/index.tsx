import React, { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { PressableScale } from '../../components/ui/PressableScale';
import { Screen } from '../../components/ui/Screen';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { BalanceCard } from '../../components/cards/BalanceCard';
import { BudgetOverviewCard } from '../../components/cards/BudgetOverviewCard';
import { GoalPreviewCard } from '../../components/cards/GoalPreviewCard';
import { SummaryCard } from '../../components/cards/SummaryCard';
import { CategoryBreakdownCard } from '../../components/dashboard/CategoryBreakdownCard';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader';
import { RecentTransactionsCard } from '../../components/dashboard/RecentTransactionsCard';
import { SpendingChartCard } from '../../components/dashboard/SpendingChartCard';
import { TAB_BAR_HEIGHT } from '../../components/navigation/TabBar';
import { spacing } from '../../constants/theme';
import { useDashboard } from '../../hooks/useFinanceData';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { TrendRange } from '../../types';

const QUICK_LINKS = [
  { label: 'Search', icon: 'search' as const, href: '/search' },
  { label: 'Accounts', icon: 'wallet' as const, href: '/accounts' },
  { label: 'Goals', icon: 'target' as const, href: '/goals' },
  { label: 'Categories', icon: 'shapes' as const, href: '/categories' },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const preferences = useAppStore((state) => state.preferences);
  const user = useAppStore((state) => state.user);
  const accounts = useAppStore((state) => state.accounts);
  const setPreferences = useAppStore((state) => state.setPreferences);

  const [range, setRange] = useState<TrendRange>('7d');
  const [refreshing, setRefreshing] = useState(false);
  const { data, loading, error, refresh } = useDashboard(range);

  const currency = preferences.currency;
  const masked = preferences.hideBalances;
  const initials = (user?.name ?? 'Spendly User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <Screen
      scroll
      padded={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg }}
      bottomInset={TAB_BAR_HEIGHT + insets.bottom + 100}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
      }
    >
      <DashboardHeader name={user?.name} initials={initials} hasUnread={preferences.notificationsEnabled} />

      {loading && !data ? (
        <View>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={5} />
        </View>
      ) : error ? (
        <Card>
          <EmptyState
            icon="alert"
            title="Could not load your dashboard"
            description={error}
            actionLabel="Try again"
            onAction={refresh}
          />
        </Card>
      ) : data ? (
        <View>
          <BalanceCard
            balance={data.totalBalance}
            currency={currency}
            income={data.summary.income}
            expense={data.summary.expense}
            changePercent={data.summary.percentageChange}
            masked={masked}
            onToggleMask={() => setPreferences({ hideBalances: !masked })}
            otherBalances={data.otherCurrencyBalances}
          />

          <View style={styles.summaryRow}>
            <SummaryCard
              label="Income"
              amount={data.summary.income}
              currency={currency}
              icon="arrow-down-left"
              tint={colors.income}
              masked={masked}
              delay={40}
            />
            <SummaryCard
              label="Expenses"
              amount={data.summary.expense}
              currency={currency}
              icon="arrow-up-right"
              tint={colors.expense}
              masked={masked}
              delay={80}
            />
            <SummaryCard
              label="Savings"
              amount={data.summary.savings}
              currency={currency}
              icon="piggy-bank"
              tint={colors.secondary}
              masked={masked}
              delay={120}
            />
          </View>

          {accounts.length === 0 ? (
            <PressableScale onPress={() => router.push('/accounts/add')} haptic="tap">
              <Card style={{ marginBottom: spacing.lg, backgroundColor: colors.accentSoft }}>
                <View style={styles.promptRow}>
                  <Icon name="wallet" size={20} color={colors.accent} />
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <AppText variant="body" weight="semibold">
                      Add your first account
                    </AppText>
                    <AppText variant="caption" muted>
                      Balances, transfers and analytics need an account to work with.
                    </AppText>
                  </View>
                  <Icon name="chevron-right" size={16} color={colors.textMuted} />
                </View>
              </Card>
            </PressableScale>
          ) : null}

          <SpendingChartCard
            range={range}
            onRangeChange={setRange}
            points={data.trend}
            total={data.trendTotal}
            previousTotal={data.trendPreviousTotal}
            currency={currency}
            masked={masked}
          />

          <BudgetOverviewCard
            limit={data.budgetLimit}
            spent={data.budgetSpent}
            currency={currency}
            masked={masked}
            onPress={() => router.push('/(tabs)/budgets')}
          />

          <CategoryBreakdownCard categories={data.categories} currency={currency} masked={masked} />

          {data.primaryGoal ? (
            <GoalPreviewCard
              goal={data.primaryGoal}
              masked={masked}
              onPress={() => router.push('/goals')}
            />
          ) : (
            <PressableScale onPress={() => router.push('/goals/add')} haptic="tap" style={{ marginBottom: spacing.lg }}>
              <Card>
                <View style={styles.promptRow}>
                  <View style={[styles.promptIcon, { backgroundColor: `${colors.accent}22` }]}>
                    <Icon name="target" size={17} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <AppText variant="body" weight="semibold">
                      Start a savings goal
                    </AppText>
                    <AppText variant="caption" muted>
                      Give the money you set aside a purpose and a deadline.
                    </AppText>
                  </View>
                  <Icon name="plus-circle" size={18} color={colors.accent} />
                </View>
              </Card>
            </PressableScale>
          )}

          <View style={styles.quickRow}>
            {QUICK_LINKS.map((link) => (
              <PressableScale
                key={link.label}
                haptic="tap"
                onPress={() => router.push(link.href)}
                style={[styles.quickLink, { backgroundColor: colors.surface, borderColor: colors.border }]}
                accessibilityRole="button"
                accessibilityLabel={link.label}
              >
                <Icon name={link.icon} size={17} color={colors.textMuted} />
                <AppText variant="micro" muted style={{ marginTop: 6 }}>
                  {link.label}
                </AppText>
              </PressableScale>
            ))}
          </View>

          <RecentTransactionsCard
            transactions={data.recent}
            currency={currency}
            masked={masked}
            onViewAll={() => router.push('/(tabs)/transactions')}
            onPressTransaction={(id) => router.push(`/transaction/details/${id}`)}
            onAdd={() => router.push('/transaction/add')}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promptIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  quickLink: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
