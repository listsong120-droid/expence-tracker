import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Transaction } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { relativeDayLabel } from '../../utils/date';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export interface TransactionRowProps {
  transaction: Transaction;
  currency: string;
  masked: boolean;
  onPress: () => void;
  compact?: boolean;
  onLongPress?: () => void;
}

export function TransactionRow({
  transaction,
  currency,
  masked,
  onPress,
  compact,
  onLongPress,
}: TransactionRowProps) {
  const { colors } = useTheme();
  const isTransfer = transaction.type === 'transfer';
  const isIncome = transaction.type === 'income';
  const tint = isTransfer ? colors.secondary : isIncome ? colors.income : colors.expense;
  const icon = isTransfer ? 'arrow-left-right' : transaction.categoryIcon ?? 'shapes';
  const title =
    transaction.merchant ||
    transaction.description ||
    (isTransfer
      ? `Transfer to ${transaction.toAccountName ?? 'account'}`
      : transaction.categoryName ?? 'Transaction');

  const subtitle = isTransfer
    ? `${transaction.accountName ?? 'Account'} → ${transaction.toAccountName ?? 'Account'}`
    : `${transaction.categoryName ?? 'Uncategorised'} · ${relativeDayLabel(transaction.date)}`;

  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      haptic="tap"
      style={[styles.row, compact ? { paddingVertical: spacing.xs } : { paddingVertical: spacing.sm }]}
      accessibilityLabel={`${title}, ${formatCurrency(transaction.amount, transaction.currency)}`}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${transaction.categoryColor ?? tint}1F` }]}>
        <Icon name={icon} size={17} color={transaction.categoryColor ?? tint} />
      </View>

      <View style={{ flex: 1, marginLeft: spacing.sm }}>
        <AppText variant="body" weight="semibold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1} style={{ marginTop: 1 }}>
          {subtitle}
        </AppText>
      </View>

      <View style={{ alignItems: 'flex-end', marginLeft: spacing.xs }}>
        <AppText variant="body" weight="semibold" tabular color={isTransfer ? colors.text : tint}>
          {isTransfer ? formatCurrency(transaction.amount, transaction.currency, { masked }) : formatCurrency(
            isIncome ? transaction.amount : -transaction.amount,
            transaction.currency,
            { masked, signed: isIncome },
          )}
        </AppText>
        {!compact ? (
          <AppText variant="micro" muted style={{ marginTop: 1 }}>
            {transaction.currency}
          </AppText>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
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
});
