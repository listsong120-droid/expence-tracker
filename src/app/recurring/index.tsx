import React, { useEffect, useState } from 'react';
import { Alert, Switch, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { IconButton } from '../../components/ui/IconButton';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { RecurringTransaction } from '../../types';
import {
  deleteRecurring,
  listRecurring,
  processDueRecurring,
  setRecurringActive,
} from '../../database/repositories/recurring';
import { cancelNotification, RECURRING_NOTIFICATION_KEY } from '../../services/notifications';
import { getScopedValue, setScopedValue } from '../../database/repositories/preferences';
import { formatCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/date';

export default function RecurringScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);
  const revision = useAppStore((state) => state.revision);
  const [items, setItems] = useState<RecurringTransaction[]>([]);

  const load = async () => {
    setItems(await listRecurring());
  };

  useEffect(() => {
    let active = true;
    listRecurring().then((next) => {
      if (active) setItems(next);
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const toggle = async (item: RecurringTransaction) => {
    await setRecurringActive(item.id, !item.isActive);
    await load();
  };

  const remove = (item: RecurringTransaction) => {
    Alert.alert('Delete recurring transaction?', 'Past entries stay in your ledger.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const map = await getScopedValue<Record<string, string>>(RECURRING_NOTIFICATION_KEY, {});
          await cancelNotification(map[item.id]);
          if (map[item.id]) {
            const next = { ...map };
            delete next[item.id];
            await setScopedValue(RECURRING_NOTIFICATION_KEY, next);
          }
          await deleteRecurring(item.id);
          await load();
          await reload();
        },
      },
    ]);
  };

  const runNow = async () => {
    const result = await processDueRecurring();
    await reload();
    await load();
    Alert.alert(
      'Recurring run complete',
      result.created > 0
        ? `${result.created} transaction${result.created === 1 ? '' : 's'} were created for due dates.`
        : 'Nothing was due — everything is already up to date.',
    );
  };

  return (
    <Screen scroll>
      <ScreenHeader
        title="Recurring"
        subtitle="Created once, recorded automatically"
        right={<IconButton name="refresh" accessibilityLabel="Run due transactions" onPress={runNow} />}
      />

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon="repeat"
            title="No recurring transactions"
            description="Add a transaction and turn on “Repeat this transaction” to automate rent, salary or subscriptions."
            actionLabel="Add transaction"
            onAction={() => router.push('/transaction/add')}
          />
        </Card>
      ) : (
        items.map((item) => (
          <Card key={item.id} style={{ marginBottom: spacing.sm }}>
            <View style={styles.header}>
              <View style={[styles.iconWrap, { backgroundColor: colors.secondarySoft }]}>
                <Icon name="repeat" size={17} color={colors.secondary} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="bodyLg" weight="semibold" numberOfLines={1}>
                  {item.merchant || item.description || 'Recurring transaction'}
                </AppText>
                <AppText variant="caption" muted>
                  {item.frequency.charAt(0).toUpperCase() + item.frequency.slice(1)} · next{' '}
                  {formatDate(item.nextRunDate)}
                </AppText>
              </View>
              <Switch
                value={item.isActive}
                onValueChange={() => toggle(item)}
                trackColor={{ true: colors.accent, false: colors.surfaceAlt }}
                thumbColor={item.isActive ? colors.onAccent : colors.textMuted}
              />
            </View>

            <View style={styles.amountRow}>
              <AppText variant="title" weight="bold" tabular color={item.type === 'income' ? colors.income : colors.text}>
                {formatCurrency(item.amount, item.currency, {
                  masked: preferences.hideBalances,
                  signed: item.type === 'income',
                })}
              </AppText>
              <AppText variant="caption" muted>
                {item.type}
                {item.endDate ? ` · ends ${formatDate(item.endDate)}` : ''}
              </AppText>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
              <Button label="Delete" size="sm" variant="ghost" onPress={() => remove(item)} />
              <Button
                label="Add similar"
                size="sm"
                variant="soft"
                onPress={() => router.push({ pathname: '/transaction/add', params: { type: item.type } })}
              />
            </View>
          </Card>
        ))
      )}

      <Button
        label="Create recurring transaction"
        variant="secondary"
        fullWidth
        onPress={() => router.push('/transaction/add')}
        style={{ marginTop: spacing.md }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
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
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
});
