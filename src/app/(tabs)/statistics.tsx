import React, { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { Screen } from '../../components/ui/Screen';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { CashflowChart } from '../../components/charts/CashflowChart';
import { TrendChart } from '../../components/charts/TrendChart';
import { DonutChart } from '../../components/charts/DonutChart';
import { InsightCard } from '../../components/cards/InsightCard';
import { TAB_BAR_HEIGHT } from '../../components/navigation/TabBar';
import { spacing } from '../../constants/theme';
import { useInsights, useStatistics } from '../../hooks/useFinanceData';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency } from '../../utils/currency';
import { formatDateShort } from '../../utils/date';

export default function StatisticsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const preferences = useAppStore((state) => state.preferences);
  const currency = preferences.currency;
  const masked = preferences.hideBalances;
  const stats = useStatistics();
  const insights = useInsights();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([stats.refresh(), insights.refresh()]);
    setRefreshing(false);
  };

  const data = stats.data;

  return (
    <Screen
      scroll
      contentContainerStyle={{ paddingTop: spacing.sm }}
      bottomInset={TAB_BAR_HEIGHT + insets.bottom + 100}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      <AppText variant="display">Insights</AppText>
      <AppText variant="caption" muted style={{ marginBottom: spacing.lg }}>
        Calculated from your recorded transactions
      </AppText>

      {stats.loading && !data ? (
        <View>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </View>
      ) : stats.error ? (
        <Card>
          <EmptyState icon="alert" title="Analytics unavailable" description={stats.error} actionLabel="Retry" onAction={stats.refresh} />
        </Card>
      ) : data ? (
        <View>
          <Card style={{ marginBottom: spacing.lg }}>
            <AppText variant="caption" muted uppercase>
              This month
            </AppText>
            <View style={styles.metricGrid}>
              {[
                { label: 'Spending', value: data.expenseTotal, tint: colors.expense, icon: 'arrow-up-right' as const },
                { label: 'Income', value: data.incomeTotal, tint: colors.income, icon: 'arrow-down-left' as const },
                { label: 'Net cash flow', value: data.netCashflow, tint: colors.secondary, icon: 'arrow-left-right' as const },
                { label: 'Avg / day', value: data.averageDaily, tint: colors.warning, icon: 'chart-line' as const },
              ].map((metric) => (
                <View key={metric.label} style={styles.metric}>
                  <View style={[styles.metricIcon, { backgroundColor: `${metric.tint}22` }]}>
                    <Icon name={metric.icon} size={13} color={metric.tint} />
                  </View>
                  <AppText variant="micro" muted uppercase style={{ marginTop: 6 }}>
                    {metric.label}
                  </AppText>
                  <AppText variant="bodyLg" weight="bold" tabular numberOfLines={1} adjustsFontSizeToFit>
                    {formatCurrency(metric.value, currency, { masked, decimals: 0 })}
                  </AppText>
                </View>
              ))}
            </View>
          </Card>

          {data.expenseTotal === 0 && data.incomeTotal === 0 ? (
            <Card style={{ marginBottom: spacing.lg }}>
              <EmptyState
                icon="chart-column"
                title="Nothing to analyse yet"
                description="Record a few transactions this month and Spendly will build the charts for you."
                actionLabel="Add transaction"
                onAction={() => router.push('/transaction/add')}
              />
            </Card>
          ) : null}

          <Card style={{ marginBottom: spacing.lg }}>
            <AppText variant="title">Cash flow</AppText>
            <AppText variant="caption" muted style={{ marginBottom: spacing.md }}>
              Six month income versus expenses
            </AppText>
            <CashflowChart data={data.cashflow} currency={currency} masked={masked} />
          </Card>

          <Card style={{ marginBottom: spacing.lg }}>
            <AppText variant="title">Spending by category</AppText>
            <AppText variant="caption" muted style={{ marginBottom: spacing.md }}>
              Where this month’s money went
            </AppText>
            {data.categories.length === 0 ? (
              <AppText variant="caption" muted>
                No expenses recorded this month.
              </AppText>
            ) : (
              <>
                <DonutChart
                  slices={data.categories.slice(0, 6).map((item) => ({
                    key: item.categoryId,
                    label: item.name,
                    value: item.amount,
                    color: item.color,
                    percentage: item.percentage,
                  }))}
                  centerLabel="Spent"
                  centerValue={formatCurrency(data.expenseTotal, currency, { masked, compact: true })}
                />
                <View style={{ marginTop: spacing.md }}>
                  {data.categories.slice(0, 6).map((item) => (
                    <View key={item.categoryId} style={styles.categoryRow}>
                      <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                      <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
                        {item.name}
                      </AppText>
                      <AppText variant="caption" muted tabular>
                        {formatCurrency(item.amount, currency, { masked, decimals: 0 })}
                      </AppText>
                    </View>
                  ))}
                </View>
              </>
            )}
          </Card>

          <Card style={{ marginBottom: spacing.lg }}>
            <AppText variant="title">Income sources</AppText>
            {data.incomeSources.length === 0 ? (
              <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
                No income recorded this month.
              </AppText>
            ) : (
              data.incomeSources.map((item) => (
                <View key={item.categoryId} style={styles.categoryRow}>
                  <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                  <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption" muted tabular>
                    {formatCurrency(item.amount, currency, { masked, decimals: 0 })}
                  </AppText>
                </View>
              ))
            )}
          </Card>

          <Card style={{ marginBottom: spacing.lg }}>
            <AppText variant="title">Spending trend</AppText>
            <AppText variant="caption" muted style={{ marginBottom: spacing.md }}>
              Last six months
            </AppText>
            <TrendChart
              points={data.monthlyExpense.map((point) => ({ key: point.key, label: point.label, value: point.value }))}
              currency={currency}
              masked={masked}
              height={130}
              color={colors.secondary}
            />
          </Card>

          <Card style={{ marginBottom: spacing.lg }}>
            <AppText variant="title">Extremes this month</AppText>
            <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
              <View style={styles.extremeRow}>
                <View style={[styles.metricIcon, { backgroundColor: colors.expenseSoft }]}>
                  <Icon name="arrow-up-right" size={13} color={colors.expense} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <AppText variant="caption" muted>
                    Highest expense
                  </AppText>
                  <AppText variant="body" weight="semibold" numberOfLines={1}>
                    {data.highestExpense
                      ? `${data.highestExpense.merchant || data.highestExpense.categoryName || 'Expense'} · ${formatDateShort(
                          data.highestExpense.date,
                        )}`
                      : 'None recorded'}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semibold" tabular>
                  {data.highestExpense
                    ? formatCurrency(data.highestExpense.amount, currency, { masked, decimals: 0 })
                    : '—'}
                </AppText>
              </View>

              <View style={styles.extremeRow}>
                <View style={[styles.metricIcon, { backgroundColor: colors.incomeSoft }]}>
                  <Icon name="arrow-down-right" size={13} color={colors.income} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <AppText variant="caption" muted>
                    Lowest expense
                  </AppText>
                  <AppText variant="body" weight="semibold" numberOfLines={1}>
                    {data.lowestExpense
                      ? `${data.lowestExpense.merchant || data.lowestExpense.categoryName || 'Expense'} · ${formatDateShort(
                          data.lowestExpense.date,
                        )}`
                      : 'None recorded'}
                  </AppText>
                </View>
                <AppText variant="caption" weight="semibold" tabular>
                  {data.lowestExpense
                    ? formatCurrency(data.lowestExpense.amount, currency, { masked, decimals: 0 })
                    : '—'}
                </AppText>
              </View>
            </View>
          </Card>

          <View style={{ marginBottom: spacing.lg }}>
            <View style={styles.sectionHeader}>
              <AppText variant="title">Smart insights</AppText>
              <AppText variant="caption" muted>
                {insights.data?.length ?? 0}
              </AppText>
            </View>
            {insights.data?.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
    marginTop: spacing.sm,
  },
  metric: {
    width: '50%',
  },
  metricIcon: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: spacing.xs,
  },
  categoryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  extremeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
});
