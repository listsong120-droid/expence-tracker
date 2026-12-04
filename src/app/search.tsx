import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppText } from '../components/ui/AppText';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { IconButton } from '../components/ui/IconButton';
import { Screen } from '../components/ui/Screen';
import { TransactionGroup } from '../components/transactions/TransactionGroup';
import { spacing, radii } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { useAppStore } from '../store/useAppStore';
import { useTransactionList } from '../hooks/useFinanceData';
import { parseSearch, SEARCH_EXAMPLES } from '../features/search/query';
import { formatCurrency } from '../utils/currency';
import { formatDate } from '../utils/date';

export default function SearchScreen() {
  const { colors } = useTheme();
  const categories = useAppStore((state) => state.categories);
  const preferences = useAppStore((state) => state.preferences);
  const currency = preferences.currency;
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');

  const parsed = useMemo(() => parseSearch(submitted, categories), [submitted, categories]);
  const results = useTransactionList(submitted ? parsed.filters : { limit: 0 });

  const answer = useMemo(() => {
    if (!submitted || !results.data) return null;
    const data = results.data;
    if (parsed.intent === 'biggest') {
      const top = data[0];
      if (!top) return 'No matching transactions found.';
      return `${formatCurrency(top.amount, top.currency)} at ${
        top.merchant || top.description || top.categoryName || 'a merchant'
      } on ${formatDate(top.date)} is your biggest ${parsed.direction === 'income' ? 'income' : 'expense'}${
        parsed.periodLabel ? ` for ${parsed.periodLabel}` : ''
      }.`;
    }

    if (parsed.intent === 'savings') {
      const income = data.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
      const expense = data.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
      return `You saved ${formatCurrency(income - expense, currency)} ${
        parsed.periodLabel ?? 'overall'
      } — ${formatCurrency(income, currency)} in, ${formatCurrency(expense, currency)} out.`;
    }

    if (parsed.intent === 'sum') {
      const filtered =
        parsed.direction === 'income'
          ? data.filter((item) => item.type === 'income')
          : data.filter((item) => item.type === 'expense');
      const total = filtered.reduce((sum, item) => sum + item.amount, 0);
      const verb = parsed.direction === 'income' ? 'earned' : 'spent';
      return `You ${verb} ${formatCurrency(total, currency)} ${
        parsed.periodLabel ?? 'in total'
      }${parsed.categoryName ? ` on ${parsed.categoryName}` : ''} across ${filtered.length} transaction${
        filtered.length === 1 ? '' : 's'
      }.`;
    }

    return null;
  }, [currency, parsed, results, submitted]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof results.data>();
    for (const transaction of results.data ?? []) {
      const bucket = map.get(transaction.date) ?? [];
      bucket.push(transaction);
      map.set(transaction.date, bucket);
    }
    return Array.from(map.entries());
  }, [results]);

  return (
    <Screen padded={false} contentContainerStyle={{ flex: 1 }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <View style={styles.headerRow}>
          <IconButton name="arrow-left" accessibilityLabel="Go back" onPress={() => router.back()} />
          <AppText variant="title" style={{ marginLeft: spacing.sm }}>
            Smart search
          </AppText>
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Icon name="search" size={17} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Ask about your money…"
            placeholderTextColor={colors.textFaint}
            selectionColor={colors.accent}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => setSubmitted(query)}
            style={[styles.input, { color: colors.text }]}
          />
          {query ? (
            <IconButton
              name="x"
              size={14}
              accessibilityLabel="Clear query"
              onPress={() => {
                setQuery('');
                setSubmitted('');
              }}
              backgroundColor="transparent"
              style={{ width: 32, height: 32 }}
            />
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs, paddingVertical: spacing.sm }}
        >
          {SEARCH_EXAMPLES.map((example) => (
            <Chip
              key={example}
              label={example}
              size="sm"
              onPress={() => {
                setQuery(example);
                setSubmitted(example);
              }}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!submitted ? (
          <Card>
            <EmptyState
              icon="search"
              title="Ask in plain English"
              description="Spendly understands questions like “how much did I spend this month?” or “show my food expenses”. Everything is answered locally from your ledger."
            />
          </Card>
        ) : (
          <>
            {answer ? (
              <Card style={{ marginBottom: spacing.md, borderColor: colors.accentSoft }}>
                <View style={styles.answerRow}>
                  <View style={[styles.answerIcon, { backgroundColor: colors.accentSoft }]}>
                    <Icon name="sparkles" size={16} color={colors.accent} />
                  </View>
                  <AppText variant="body" weight="medium" style={{ flex: 1, marginLeft: spacing.sm }}>
                    {answer}
                  </AppText>
                </View>
              </Card>
            ) : null}

            <View style={styles.resultHeader}>
              <AppText variant="caption" muted uppercase>
                {results.data?.length ?? 0} results
              </AppText>
              {parsed.periodLabel ? (
                <AppText variant="caption" muted>
                  {parsed.periodLabel}
                </AppText>
              ) : null}
            </View>

            {results.loading ? (
              <AppText variant="caption" muted>
                Searching…
              </AppText>
            ) : groups.length === 0 ? (
              <Card>
                <EmptyState
                  icon="search"
                  title="Nothing matched"
                  description="Try a shorter question, a category name, or a period like “last month”."
                />
              </Card>
            ) : (
              groups.map(([date, items]) => (
                <TransactionGroup
                  key={date}
                  date={date}
                  transactions={items ?? []}
                  currency={currency}
                  masked={preferences.hideBalances}
                  onPress={(id) => router.push(`/transaction/details/${id}`)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>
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
    height: 54,
  },
  input: {
    flex: 1,
    marginLeft: spacing.xs,
    fontSize: 15,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  answerIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
});
