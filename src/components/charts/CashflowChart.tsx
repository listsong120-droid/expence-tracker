import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { radii, spacing } from '../../constants/theme';
import { useMotion } from '../../hooks/useMotion';
import { useTheme } from '../../hooks/useTheme';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { PressableScale } from '../ui/PressableScale';

export interface CashflowEntry {
  key: string;
  label: string;
  income: number;
  expense: number;
}

export interface CashflowChartProps {
  data: CashflowEntry[];
  currency: string;
  height?: number;
  masked?: boolean;
}

interface BarProps {
  value: number;
  max: number;
  height: number;
  color: string;
}

function Bar({ value, max, height, color }: BarProps) {
  const { base } = useMotion();
  const ratio = useSharedValue(0);
  useEffect(() => {
    ratio.value = withTiming(max > 0 ? value / max : 0, { duration: base });
  }, [base, max, ratio, value]);
  const animatedStyle = useAnimatedStyle(() => ({ height: `${Math.max(ratio.value * 100, value > 0 ? 3 : 0)}%` }));
  return (
    <View style={[styles.barTrack, { height }]}>
      <Animated.View style={[styles.bar, { backgroundColor: color }, animatedStyle]} />
    </View>
  );
}

export function CashflowChart({ data, currency, height = 130, masked }: CashflowChartProps) {
  const { colors } = useTheme();
  const [active, setActive] = useState<string | null>(data.length ? data[data.length - 1].key : null);
  const max = Math.max(1, ...data.flatMap((entry) => [entry.income, entry.expense]));
  const activeEntry = data.find((entry) => entry.key === active) ?? null;

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.income }]} />
          <AppText variant="micro" muted uppercase>
            Income
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.expense }]} />
          <AppText variant="micro" muted uppercase>
            Expense
          </AppText>
        </View>
        {activeEntry ? (
          <AppText variant="caption" muted style={{ marginLeft: 'auto' }} numberOfLines={1}>
            {activeEntry.label} · {formatCurrency(activeEntry.income - activeEntry.expense, currency, { masked, signed: true })}
          </AppText>
        ) : null}
      </View>

      <View style={[styles.chart, { height, borderColor: colors.borderSoft }]}>
        {data.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="caption" muted>
              No cash flow recorded yet
            </AppText>
          </View>
        ) : (
          data.map((entry) => (
            <PressableScale
              key={entry.key}
              haptic="select"
              onPress={() => setActive(entry.key)}
              style={styles.group}
            >
              <View style={styles.bars}>
                <Bar value={entry.income} max={max} height={height - 34} color={colors.income} />
                <Bar value={entry.expense} max={max} height={height - 34} color={colors.expense} />
              </View>
              <AppText
                variant="micro"
                muted
                style={{ marginTop: spacing.xxs, opacity: active === entry.key ? 1 : 0.6 }}
              >
                {entry.label}
              </AppText>
            </PressableScale>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  group: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  barTrack: {
    width: 8,
    justifyContent: 'flex-end',
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: radii.pill,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
