import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { IconButton } from '../../../components/ui/IconButton';
import { Screen } from '../../../components/ui/Screen';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { spacing, radii } from '../../../constants/theme';
import { useTheme } from '../../../hooks/useTheme';
import { useAppStore } from '../../../store/useAppStore';
import { deleteTransaction, getTransaction, restoreTransaction } from '../../../database/repositories/transactions';
import type { Transaction } from '../../../types';
import { formatCurrency } from '../../../utils/currency';
import { formatDate } from '../../../utils/date';
import { haptics } from '../../../services/haptics';

export default function TransactionDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const result = await getTransaction(String(id));
    setTransaction(result);
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]),
  );

  const remove = () => {
    if (!transaction) return;
    Alert.alert('Delete transaction?', 'You can undo this straight away.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const removed = await deleteTransaction(transaction.id);
          await reload();
          haptics.warning();
          if (!removed) return;
          router.back();
          setTimeout(() => {
            Alert.alert('Transaction deleted', 'This entry has been removed from your ledger.', [
              {
                text: 'Undo',
                onPress: async () => {
                  await restoreTransaction(removed);
                  await reload();
                  haptics.success();
                },
              },
              { text: 'OK', style: 'cancel' },
            ]);
          }, 220);
        },
      },
    ]);
  };

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title="Transaction" />
        <AppText variant="caption" muted>
          Loading…
        </AppText>
      </Screen>
    );
  }

  if (!transaction) {
    return (
      <Screen>
        <ScreenHeader title="Transaction" />
        <AppText variant="body" muted>
          This transaction could not be found. It may have been deleted.
        </AppText>
      </Screen>
    );
  }

  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';
  const tint = isTransfer ? colors.secondary : isIncome ? colors.income : colors.expense;

  const rows = [
    { label: 'Type', value: transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1) },
    { label: 'Date', value: formatDate(transaction.date) },
    {
      label: 'Category',
      value: transaction.categoryName ?? (isTransfer ? 'Transfer' : 'Uncategorised'),
    },
    { label: 'Account', value: transaction.accountName ?? '—' },
    ...(isTransfer ? [{ label: 'To account', value: transaction.toAccountName ?? '—' }] : []),
    { label: 'Currency', value: transaction.currency },
    ...(transaction.merchant ? [{ label: 'Merchant', value: transaction.merchant }] : []),
    ...(transaction.description ? [{ label: 'Description', value: transaction.description }] : []),
    ...(transaction.notes ? [{ label: 'Notes', value: transaction.notes }] : []),
    ...(transaction.recurringId ? [{ label: 'Source', value: 'Recurring transaction' }] : []),
  ];

  return (
    <Screen scroll>
      <ScreenHeader
        title="Transaction"
        right={
          <IconButton
            name="pencil"
            accessibilityLabel="Edit transaction"
            onPress={() => router.push(`/transaction/edit/${transaction.id}`)}
          />
        }
      />

      <Animated.View entering={FadeInDown.duration(300)}>
        <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
          <View style={[styles.iconWrap, { backgroundColor: `${transaction.categoryColor ?? tint}22` }]}>
            <Icon
              name={isTransfer ? 'arrow-left-right' : transaction.categoryIcon ?? 'shapes'}
              size={24}
              color={transaction.categoryColor ?? tint}
            />
          </View>
          <AppText
            variant="display"
            weight="bold"
            tabular
            color={isTransfer ? colors.text : tint}
            style={{ marginTop: spacing.md }}
          >
            {isTransfer
              ? formatCurrency(transaction.amount, transaction.currency, { masked: preferences.hideBalances })
              : formatCurrency(isIncome ? transaction.amount : -transaction.amount, transaction.currency, {
                  masked: preferences.hideBalances,
                  signed: isIncome,
                })}
          </AppText>
          <AppText variant="body" muted style={{ marginTop: 2 }} numberOfLines={2}>
            {transaction.merchant || transaction.description || transaction.categoryName || 'Transaction'}
          </AppText>
          <AppText variant="caption" muted style={{ marginTop: 4 }}>
            {formatDate(transaction.date)}
          </AppText>
        </Card>

        <Card style={{ marginTop: spacing.md, paddingHorizontal: spacing.md }}>
          {rows.map((row, index) => (
            <View
              key={row.label}
              style={[
                styles.row,
                index < rows.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.borderSoft,
                },
              ]}
            >
              <AppText variant="caption" muted>
                {row.label}
              </AppText>
              <AppText variant="caption" weight="medium" style={{ maxWidth: '62%', textAlign: 'right' }}>
                {row.value}
              </AppText>
            </View>
          ))}
        </Card>

        <View style={styles.actions}>
          <Button
            label="Edit"
            variant="secondary"
            onPress={() => router.push(`/transaction/edit/${transaction.id}`)}
            style={{ flex: 1 }}
          />
          <Button label="Delete" variant="danger" onPress={remove} style={{ flex: 1, marginLeft: spacing.sm }} />
        </View>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
