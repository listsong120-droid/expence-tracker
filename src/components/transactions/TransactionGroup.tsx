import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Transaction } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { relativeDayLabel } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { TransactionRow } from './TransactionRow';

export interface TransactionGroupProps {
  date: string;
  transactions: Transaction[];
  currency: string;
  masked: boolean;
  onPress: (id: string) => void;
  onLongPress?: (transaction: Transaction) => void;
}

export function TransactionGroup({ date, transactions, currency, masked, onPress, onLongPress }: TransactionGroupProps) {
  const { colors } = useTheme();
  const dayTotal = transactions.reduce((total, transaction) => {
    if (transaction.type === 'expense') return total - transaction.amount;
    if (transaction.type === 'income') return total + transaction.amount;
    return total;
  }, 0);

  return (
    <View style={{ marginBottom: spacing.md }}>
      <View style={styles.header}>
        <AppText variant="micro" muted uppercase>
          {relativeDayLabel(date)}
        </AppText>
        <AppText
          variant="caption"
          weight="semibold"
          tabular
          color={dayTotal >= 0 ? colors.income : colors.textMuted}
        >
          {formatCurrency(dayTotal, currency, { masked, signed: dayTotal > 0 })}
        </AppText>
      </View>

      <View
        style={[
          styles.group,
          { backgroundColor: colors.surface, borderColor: colors.borderSoft },
        ]}
      >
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
              onPress={() => onPress(transaction.id)}
              onLongPress={onLongPress ? () => onLongPress(transaction) : undefined}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs,
  },
  group: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
  },
});
