import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Transaction } from '../../types';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { PressableScale } from '../ui/PressableScale';
import { TransactionRow } from '../transactions/TransactionRow';

export interface RecentTransactionsCardProps {
  transactions: Transaction[];
  currency: string;
  masked: boolean;
  onViewAll: () => void;
  onPressTransaction: (id: string) => void;
  onAdd: () => void;
}

export function RecentTransactionsCard({
  transactions,
  currency,
  masked,
  onViewAll,
  onPressTransaction,
  onAdd,
}: RecentTransactionsCardProps) {
  const { colors } = useTheme();

  return (
    <Card style={{ marginBottom: spacing.lg }}>
      <View style={styles.header}>
        <AppText variant="title">Recent activity</AppText>
        <PressableScale onPress={onViewAll} haptic="tap" accessibilityLabel="View all transactions">
          <AppText variant="caption" weight="semibold" color={colors.accent}>
            View all
          </AppText>
        </PressableScale>
      </View>

      {transactions.length === 0 ? (
        <EmptyState
          icon="receipt"
          title="Nothing here yet"
          description="Record your first transaction and it will show up here instantly."
          actionLabel="Add transaction"
          onAction={onAdd}
        />
      ) : (
        <View style={{ marginTop: spacing.xs }}>
          {transactions.map((transaction, index) => (
            <View
              key={transaction.id}
              style={[
                index < transactions.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.borderSoft,
                },
              ]}
            >
              <TransactionRow
                transaction={transaction}
                currency={currency}
                masked={masked}
                onPress={() => onPressTransaction(transaction.id)}
                compact
              />
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
});
