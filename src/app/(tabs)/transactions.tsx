import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { IconButton } from '../../components/ui/IconButton';
import { PressableScale } from '../../components/ui/PressableScale';
import { Screen } from '../../components/ui/Screen';
import { Sheet } from '../../components/ui/Sheet';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { TAB_BAR_HEIGHT } from '../../components/navigation/TabBar';
import { TransactionGroup } from '../../components/transactions/TransactionGroup';
import { spacing, radii } from '../../constants/theme';
import { useTransactionList } from '../../hooks/useFinanceData';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { SortOption, Transaction, TransactionType } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { monthDateRange, monthLabel, addMonths } from '../../utils/date';

type TypeFilter = 'all' | TransactionType;

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'date_desc', label: 'Newest first' },
  { value: 'date_asc', label: 'Oldest first' },
  { value: 'amount_desc', label: 'Highest amount' },
  { value: 'amount_asc', label: 'Lowest amount' },
];

export default function TransactionsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const preferences = useAppStore((state) => state.preferences);
  const accounts = useAppStore((state) => state.accounts);
  const categories = useAppStore((state) => state.categories);

  const [monthOffset, setMonthOffset] = useState(0);
  const [type, setType] = useState<TypeFilter>('all');
  const [search, setSearch] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [accountIds, setAccountIds] = useState<string[]>([]);
  const [sort, setSort] = useState<SortOption>('date_desc');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const range = monthDateRange(monthOffset);
  const currency = preferences.currency;
  const masked = preferences.hideBalances;

  const monthFilters = useMemo(
    () => ({ startDate: range.start, endDate: range.end, sort: 'date_desc' as SortOption }),
    [range.start, range.end],
  );

  const monthQuery = useTransactionList(monthFilters);

  const filters = useMemo(
    () => ({
      startDate: range.start,
      endDate: range.end,
      sort,
      search: search.trim() || undefined,
      types: type === 'all' ? undefined : [type],
      categoryIds: categoryIds.length ? categoryIds : undefined,
      accountIds: accountIds.length ? accountIds : undefined,
    }),
    [accountIds, categoryIds, range.end, range.start, search, sort, type],
  );

  const list = useTransactionList(filters);

  const filteredCategories = categories.filter((category) =>
    type === 'all' ? true : category.type === (type === 'income' ? 'income' : 'expense'),
  );

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of list.data ?? []) {
      const bucket = map.get(transaction.date) ?? [];
      bucket.push(transaction);
      map.set(transaction.date, bucket);
    }
    return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
  }, [list.data]);

  // One FlatList row per date group; the group component renders its own rows,
  // so very large ledgers stay cheap to scroll.
  const flat = useMemo(
    () => groups.map((group) => ({ kind: 'header' as const, key: `h-${group.date}`, date: group.date, items: group.items })),
    [groups],
  );

  const monthTotals = useMemo(() => {
    const income = (monthQuery.data ?? [])
      .filter((item) => item.type === 'income')
      .reduce((sum, item) => sum + item.amount, 0);
    const expense = (monthQuery.data ?? [])
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + item.amount, 0);
    return { income, expense, net: income - expense };
  }, [monthQuery.data]);

  const activeFilterCount =
    (type !== 'all' ? 1 : 0) + (categoryIds.length > 0 ? 1 : 0) + (accountIds.length > 0 ? 1 : 0) + (sort !== 'date_desc' ? 1 : 0);

  const refMonth = addMonths(new Date(), monthOffset);

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([monthQuery.refresh(), list.refresh()]);
    setRefreshing(false);
  };

  return (
    <Screen
      padded={false}
      contentContainerStyle={{ flex: 1 }}
      edges={['top']}
      bottomInset={TAB_BAR_HEIGHT + insets.bottom}
    >
      <FlatList
        data={flat}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 110,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.accent} />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <AppText variant="display">Activity</AppText>
                <AppText variant="caption" muted style={{ marginTop: 2 }}>
                  Every rupee, accounted for
                </AppText>
              </View>
              <IconButton name="search" accessibilityLabel="Smart search" onPress={() => router.push('/search')} />
            </View>

            <View style={[styles.searchBox, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Icon name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search merchant, note or amount"
                placeholderTextColor={colors.textFaint}
                selectionColor={colors.accent}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {search ? (
                <PressableScale onPress={() => setSearch('')} haptic="tap" accessibilityLabel="Clear search">
                  <Icon name="x" size={16} color={colors.textMuted} />
                </PressableScale>
              ) : null}
              <PressableScale
                onPress={() => setFiltersOpen(true)}
                haptic="tap"
                style={[styles.filterButton, { backgroundColor: activeFilterCount ? colors.accentSoft : colors.surface }]}
                accessibilityLabel="Open filters"
              >
                <Icon name="filter" size={15} color={activeFilterCount ? colors.accent : colors.textMuted} />
                {activeFilterCount ? (
                  <AppText variant="micro" weight="bold" color={colors.accent} style={{ marginLeft: 4 }}>
                    {activeFilterCount}
                  </AppText>
                ) : null}
              </PressableScale>
            </View>

            <View style={styles.monthRow}>
              <IconButton
                name="chevron-left"
                accessibilityLabel="Previous month"
                onPress={() => setMonthOffset((value) => value - 1)}
                style={{ width: 34, height: 34 }}
              />
              <PressableScale
                onPress={() => setMonthOffset(0)}
                haptic="tap"
                style={{ paddingHorizontal: spacing.sm }}
                accessibilityLabel="Jump to current month"
              >
                <AppText variant="body" weight="semibold">
                  {monthLabel(refMonth)}
                </AppText>
              </PressableScale>
              <IconButton
                name="chevron-right"
                accessibilityLabel="Next month"
                onPress={() => setMonthOffset((value) => Math.min(0, value + 1))}
                style={{ width: 34, height: 34 }}
              />
              <AppText variant="caption" muted style={{ marginLeft: 'auto' }}>
                {list.data?.length ?? 0} entries
              </AppText>
            </View>

            <Card style={{ marginBottom: spacing.md }}>
              <View style={styles.totalsRow}>
                {[
                  { label: 'Income', value: monthTotals.income, color: colors.income },
                  { label: 'Expense', value: monthTotals.expense, color: colors.expense },
                  { label: 'Net', value: monthTotals.net, color: colors.text },
                ].map((item) => (
                  <View key={item.label} style={{ flex: 1 }}>
                    <AppText variant="micro" muted uppercase>
                      {item.label}
                    </AppText>
                    <AppText variant="bodyLg" weight="bold" tabular color={item.color} numberOfLines={1} adjustsFontSizeToFit>
                      {formatCurrency(item.value, currency, { masked, decimals: 0, signed: item.label === 'Net' })}
                    </AppText>
                  </View>
                ))}
              </View>
            </Card>

            <View style={styles.typeRow}>
              {(['all', 'expense', 'income', 'transfer'] as TypeFilter[]).map((option) => (
                <Chip
                  key={option}
                  label={option === 'all' ? 'All' : option.charAt(0).toUpperCase() + option.slice(1)}
                  selected={type === option}
                  onPress={() => setType(option)}
                  size="sm"
                />
              ))}
            </View>

            {list.loading && !list.data ? <SkeletonCard lines={4} /> : null}
            {list.error ? (
              <Card>
                <EmptyState
                  icon="alert"
                  title="Could not load transactions"
                  description={list.error}
                  actionLabel="Retry"
                  onAction={list.refresh}
                />
              </Card>
            ) : null}
            {!list.loading && list.data && list.data.length === 0 ? (
              <Card>
                <EmptyState
                  icon="receipt"
                  title="No matching transactions"
                  description={
                    activeFilterCount > 0 || search
                      ? 'Try clearing your filters or searching for something else.'
                      : 'Add your first transaction for this month to see it here.'
                  }
                  actionLabel="Add transaction"
                  onAction={() => router.push('/transaction/add')}
                />
              </Card>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <TransactionGroup
            date={item.date}
            transactions={item.items}
            currency={currency}
            masked={masked}
            onPress={(id) => router.push(`/transaction/details/${id}`)}
            onLongPress={(transaction) => router.push(`/transaction/edit/${transaction.id}`)}
          />
        )}
        ListFooterComponent={<View style={{ height: 40 }} />}
      />

      <Sheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters & sorting"
        subtitle="Narrow the ledger without losing context."
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <PressableScale
              onPress={() => {
                setCategoryIds([]);
                setAccountIds([]);
                setSort('date_desc');
                setType('all');
              }}
              haptic="tap"
              style={[styles.resetButton, { borderColor: colors.border }]}
            >
              <AppText variant="caption" weight="semibold" muted>
                Reset
              </AppText>
            </PressableScale>
            <PressableScale
              onPress={() => setFiltersOpen(false)}
              haptic="tap"
              style={[styles.resetButton, { backgroundColor: colors.accent, borderColor: colors.accent, flex: 2 }]}
            >
              <AppText variant="caption" weight="semibold" color={colors.onAccent}>
                Show {list.data?.length ?? 0} results
              </AppText>
            </PressableScale>
          </View>
        }
      >
        <AppText variant="caption" muted uppercase>
          Categories
        </AppText>
        <View style={styles.chipWrap}>
          {filteredCategories.map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              size="sm"
              selected={categoryIds.includes(category.id)}
              onPress={() =>
                setCategoryIds((current) =>
                  current.includes(category.id)
                    ? current.filter((id) => id !== category.id)
                    : [...current, category.id],
                )
              }
            />
          ))}
        </View>

        <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
          Accounts
        </AppText>
        <View style={styles.chipWrap}>
          {accounts.map((account) => (
            <Chip
              key={account.id}
              label={account.name}
              size="sm"
              selected={accountIds.includes(account.id)}
              onPress={() =>
                setAccountIds((current) =>
                  current.includes(account.id)
                    ? current.filter((id) => id !== account.id)
                    : [...current, account.id],
                )
              }
            />
          ))}
        </View>

        <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
          Sort by
        </AppText>
        <View style={styles.chipWrap}>
          {SORT_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              size="sm"
              selected={sort === option.value}
              onPress={() => setSort(option.value)}
            />
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    height: 50,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.xs,
    fontSize: 14,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    height: 36,
    borderRadius: radii.sm,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  totalsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
    flexWrap: 'wrap',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  resetButton: {
    flex: 1,
    height: 48,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
