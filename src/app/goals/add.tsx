import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ColorPicker, IconPicker } from '../../components/forms/ColorIconPicker';
import { DateField } from '../../components/forms/DateField';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { SavingsGoal } from '../../types';
import { createGoal, getGoal, updateGoal } from '../../database/repositories/goals';
import { parseAmount } from '../../utils/currency';
import { haptics } from '../../services/haptics';

export default function GoalFormScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);

  const [existing, setExisting] = useState<SavingsGoal | null>(null);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState('#B8F36B');
  const [icon, setIcon] = useState('target');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getGoal(String(id)).then((goal) => {
      if (!goal) return;
      setExisting(goal);
      setTitle(goal.title);
      setTarget(String(goal.targetAmount));
      setTargetDate(goal.targetDate ?? '');
      setColor(goal.color);
      setIcon(goal.icon);
    });
  }, [id]);

  const save = async () => {
    const parsed = parseAmount(target);
    if (!title.trim()) {
      setError('Give your goal a name.');
      return;
    }
    if (!parsed || parsed <= 0) {
      setError('Enter a target amount greater than zero.');
      return;
    }
    try {
      const payload = {
        title: title.trim(),
        targetAmount: parsed,
        targetDate: targetDate || null,
        color,
        icon,
        currency: existing?.currency ?? preferences.currency,
      };
      if (existing) await updateGoal(existing.id, payload);
      else await createGoal(payload);
      await reload();
      haptics.success();
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The goal could not be saved.');
    }
  };

  return (
    <Screen scroll>
      <ScreenHeader title={existing ? 'Edit goal' : 'New goal'} subtitle="Every contribution is recorded" />

      <Input label="Goal name" value={title} onChangeText={setTitle} placeholder="e.g. Emergency fund" />
      <Input
        label="Target amount"
        value={target}
        onChangeText={(text) => setTarget(text.replace(/[^0-9.]/g, ''))}
        keyboardType="decimal-pad"
        placeholder="0"
        containerStyle={{ marginTop: spacing.md }}
        hint={`Saved in ${existing?.currency ?? preferences.currency}`}
      />

      <DateField label="Target date (optional)" value={targetDate || new Date().toISOString().slice(0, 10)} onChange={setTargetDate} allowClear />

      <ColorPicker value={color} onChange={setColor} />
      <IconPicker value={icon} onChange={setIcon} />

      <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
        <View style={styles.previewRow}>
          <View style={[styles.previewIcon, { backgroundColor: `${color}22` }]}>
            <Icon name={icon} size={18} color={color} />
          </View>
          <View style={{ marginLeft: spacing.sm, flex: 1 }}>
            <AppText variant="body" weight="semibold" numberOfLines={1}>
              {title || 'Goal preview'}
            </AppText>
            <AppText variant="caption" muted>
              {existing
                ? `Saved ${existing.currentAmount} of ${existing.targetAmount}`
                : `Target ${target || 0} · ${preferences.currency}`}
            </AppText>
          </View>
        </View>
      </Card>

      {error ? (
        <AppText variant="caption" color={colors.expense} style={{ marginTop: spacing.md }}>
          {error}
        </AppText>
      ) : null}

      <Button label={existing ? 'Save goal' : 'Create goal'} onPress={save} fullWidth size="lg" style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
