import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Chip } from '../components/ui/Chip';
import { Input } from '../components/ui/Input';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { spacing } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { useAppStore } from '../store/useAppStore';
import type { Budget, BudgetPeriod } from '../types';
import { createBudget, deleteBudget, getBudget, updateBudget } from '../database/repositories/budgets';
import { parseAmount } from '../utils/currency';
import { todayISO } from '../utils/date';
import { haptics } from '../services/haptics';

export default function BudgetFormScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const preferences = useAppStore((state) => state.preferences);
  const categories = useAppStore((state) => state.categories);
  const reload = useAppStore((state) => state.reload);

  const [existing, setExisting] = useState<Budget | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getBudget(String(id)).then((budget) => {
      if (!budget) return;
      setExisting(budget);
      setName(budget.name);
      setAmount(String(budget.amount));
      setPeriod(budget.period);
      setCategoryId(budget.categoryId);
    });
  }, [id]);

  const save = async () => {
    const parsed = parseAmount(amount);
    if (!name.trim()) {
      setError('Give your budget a name.');
      return;
    }
    if (!parsed || parsed <= 0) {
      setError('Enter a budget amount greater than zero.');
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        categoryId,
        amount: parsed,
        period,
        currency: existing?.currency ?? preferences.currency,
        startDate: existing?.startDate ?? todayISO(),
      };
      if (existing) await updateBudget(existing.id, payload);
      else await createBudget(payload);
      await reload();
      haptics.success();
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The budget could not be saved.');
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete budget?', 'Spending history is not affected.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(existing.id);
          await reload();
          router.back();
        },
      },
    ]);
  };

  const expenseCategories = categories.filter((category) => category.type === 'expense');

  return (
    <Screen scroll>
      <ScreenHeader
        title={existing ? 'Edit budget' : 'New budget'}
        subtitle="Budgets track expenses only — transfers never count"
      />

      <Input label="Budget name" value={name} onChangeText={setName} placeholder="e.g. Groceries" />

      <Input
        label="Limit"
        value={amount}
        onChangeText={(text) => setAmount(text.replace(/[^0-9.]/g, ''))}
        keyboardType="decimal-pad"
        placeholder="0"
        containerStyle={{ marginTop: spacing.md }}
        hint={`Measured in ${existing?.currency ?? preferences.currency}`}
      />

      <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
        Period
      </AppText>
      <View style={styles.chipRow}>
        {(['monthly', 'weekly'] as BudgetPeriod[]).map((option) => (
          <Chip
            key={option}
            label={option === 'monthly' ? 'Monthly' : 'Weekly'}
            selected={period === option}
            onPress={() => setPeriod(option)}
          />
        ))}
      </View>

      <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
        Applies to
      </AppText>
      <View style={styles.chipRow}>
        <Chip label="All categories" selected={categoryId === null} onPress={() => setCategoryId(null)} />
        {expenseCategories.map((category) => (
          <Chip
            key={category.id}
            label={category.name}
            selected={categoryId === category.id}
            onPress={() => setCategoryId(category.id)}
          />
        ))}
      </View>

      <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
        <AppText variant="caption" muted>
          Spendly recalculates utilisation from your recorded expenses every time the app opens.
          At 90% you get a local alert so nothing sneaks up on you.
        </AppText>
      </Card>

      {error ? (
        <AppText variant="caption" color={colors.expense} style={{ marginTop: spacing.md }}>
          {error}
        </AppText>
      ) : null}

      <Button label={existing ? 'Save budget' : 'Create budget'} onPress={save} fullWidth size="lg" style={{ marginTop: spacing.lg }} />
      {existing ? (
        <Button label="Delete budget" variant="ghost" onPress={remove} fullWidth style={{ marginTop: spacing.xs }} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
