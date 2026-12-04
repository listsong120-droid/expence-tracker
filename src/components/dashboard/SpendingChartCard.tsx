import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { TrendPoint, TrendRange } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { SegmentedControl } from '../ui/SegmentedControl';
import { TrendChart } from '../charts/TrendChart';

export interface SpendingChartCardProps {
  range: TrendRange;
  onRangeChange: (range: TrendRange) => void;
  points: TrendPoint[];
  total: number;
  previousTotal: number;
  currency: string;
  masked: boolean;
}

const RANGES: { label: string; value: TrendRange }[] = [
  { label: '7D', value: '7d' },
  { label: '30D', value: '30d' },
  { label: '6M', value: '6m' },
  { label: '1Y', value: '1y' },
];

export function SpendingChartCard({
  range,
  onRangeChange,
  points,
  total,
  previousTotal,
  currency,
  masked,
}: SpendingChartCardProps) {
  const { colors } = useTheme();
  const change = previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : total > 0 ? 100 : 0;
  const down = change <= 0;

  return (
    <Card style={{ marginBottom: spacing.lg }}>
      <View style={styles.header}>
        <View>
          <AppText variant="title">Spending trend</AppText>
          <AppText variant="caption" muted style={{ marginTop: 1 }}>
            Total {formatCurrency(total, currency, { masked, decimals: 0 })}
          </AppText>
        </View>
        <View style={[styles.changePill, { backgroundColor: down ? colors.incomeSoft : colors.expenseSoft }]}>
          <Icon name={down ? 'arrow-down-right' : 'arrow-up-right'} size={12} color={down ? colors.income : colors.expense} />
          <AppText variant="micro" weight="semibold" color={down ? colors.income : colors.expense} style={{ marginLeft: 3 }}>
            {`${Math.abs(Math.round(change))}%`}
          </AppText>
        </View>
      </View>

      <SegmentedControl options={RANGES} value={range} onChange={onRangeChange} style={{ marginVertical: spacing.md }} />

      <TrendChart points={points} currency={currency} masked={masked} />

      <AppText variant="caption" muted style={{ marginTop: spacing.sm }}>
        {previousTotal > 0
          ? `Previous period ${formatCurrency(previousTotal, currency, { masked, decimals: 0 })} · ${
              down ? 'spending is down' : 'spending is up'
            }`
          : 'No comparable spending in the previous period'}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
