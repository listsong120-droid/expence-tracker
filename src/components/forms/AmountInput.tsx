import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { fontFamily, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { currencySymbol } from '../../utils/currency';
import { AppText } from '../ui/AppText';

export interface AmountInputProps {
  value: string;
  onChangeText: (value: string) => void;
  currency: string;
  autoFocus?: boolean;
  error?: string | null;
}

/** Oversized, centred amount field — the anchor of the add-transaction screen. */
export function AmountInput({ value, onChangeText, currency, autoFocus, error }: AmountInputProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <AppText variant="micro" muted uppercase>
        Amount
      </AppText>
      <View style={styles.row}>
        <AppText variant="display" weight="semibold" muted style={styles.symbol}>
          {currencySymbol(currency)}
        </AppText>
        <TextInput
          value={value}
          onChangeText={(text) => onChangeText(text.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.accent}
          autoFocus={autoFocus}
          maxLength={12}
          style={[styles.input, { color: colors.text, fontFamily: fontFamily.bold }]}
          accessibilityLabel="Transaction amount"
        />
      </View>
      {error ? (
        <AppText variant="caption" color={colors.expense}>
          {error}
        </AppText>
      ) : (
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  symbol: {
    marginRight: spacing.xs,
    marginTop: 6,
  },
  input: {
    fontSize: 46,
    lineHeight: 56,
    minWidth: 120,
    textAlign: 'center',
    padding: 0,
    fontVariant: ['tabular-nums'],
  },
  rule: {
    height: 1,
    width: 90,
    marginTop: spacing.sm,
  },
});
