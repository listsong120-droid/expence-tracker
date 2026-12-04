import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { CategorySpend } from '../../types';
import { chartPalette } from '../../constants/colors';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { DonutChart } from '../charts/DonutChart';
import { EmptyState } from '../ui/EmptyState';

export interface CategoryBreakdownCardProps {
  categories: CategorySpend[];
  currency: string;
  masked: boolean;
}

export function CategoryBreakdownCard({ categories, currency, masked }: CategoryBreakdownCardProps) {
  const { colors } = useTheme();
  const total = categories.reduce((sum, item) => sum + item.amount, 0);

  const top = categories.slice(0, 5);
  const rest = categories.slice(5);
  const slices = [
    ...top.map((item, index) => ({
      key: item.categoryId,
      label: item.name,
      value: item.amount,
      color: item.color || chartPalette[index % chartPalette.length],
      percentage: item.percentage,
    })),
    ...(rest.length > 0
      ? [
          {
            key: 'rest',
            label: `Other (${rest.length})`,
            value: rest.reduce((sum, item) => sum + item.amount, 0),
            color: colors.textFaint,
            percentage: rest.reduce((sum, item) => sum + item.percentage, 0),
          },
        ]
      : []),
  ];

  return (
    <Card style={{ marginBottom: spacing.lg }}>
      <View style={styles.header}>
        <AppText variant="title">Categories</AppText>
        <AppText variant="caption" muted onPress={() => router.push('/categories')}>
          Manage
        </AppText>
      </View>

      {categories.length === 0 ? (
        <EmptyState
          icon="chart-pie"
          title="No spending yet"
          description="Category breakdown appears once you record an expense this month."
        />
      ) : (
        <View style={{ marginTop: spacing.md }}>
          <DonutChart
            slices={slices}
            centerLabel="Spent"
            centerValue={formatCurrency(total, currency, { masked, compact: true })}
            onSelect={(key) => {
              if (!key) return;
              const category = categories.find((item) => item.categoryId === key);
              if (category) router.push('/categories');
            }}
          />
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
  },
});
