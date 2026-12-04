import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/IconButton';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { Sheet } from '../../components/ui/Sheet';
import { AccountCard } from '../../components/cards/AccountCard';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency } from '../../utils/currency';
import type { Account } from '../../types';
import { accountTransactionCount, deleteAccount, setAccountArchived } from '../../database/repositories/accounts';
import { haptics } from '../../services/haptics';

export default function AccountsScreen() {
  const { colors } = useTheme();
  const accounts = useAppStore((state) => state.accounts);
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);
  const [selected, setSelected] = useState<Account | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [allAccounts, setAllAccounts] = useState<Account[] | null>(null);

  const loadArchived = async () => {
    const { listAccounts } = await import('../../database/repositories/accounts');
    setAllAccounts(await listAccounts(true));
  };

  const visible = (showArchived && allAccounts ? allAccounts : accounts).filter(
    (account) => showArchived || !account.archived,
  );

  const totalByCurrency = visible.reduce<Record<string, number>>((totals, account) => {
    if (account.archived) return totals;
    totals[account.currency] = (totals[account.currency] ?? 0) + account.currentBalance;
    return totals;
  }, {});

  const archive = async (account: Account) => {
    await setAccountArchived(account.id, !account.archived);
    await loadArchived();
    await reload();
    haptics.tap();
    setSelected(null);
  };

  const remove = async (account: Account) => {
    const count = await accountTransactionCount(account.id);
    if (count > 0) {
      Alert.alert(
        'Account has history',
        `This account is referenced by ${count} transaction${count === 1 ? '' : 's'}. Archive it instead to keep your ledger accurate.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Archive account',
            onPress: async () => {
              await setAccountArchived(account.id, true);
              await loadArchived();
              await reload();
              setSelected(null);
            },
          },
        ],
      );
      return;
    }
    Alert.alert('Delete account?', 'This removes the account permanently.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount(account.id);
            await loadArchived();
            await reload();
            haptics.warning();
          } catch (error) {
            Alert.alert('Could not delete', error instanceof Error ? error.message : 'Unknown error');
          }
          setSelected(null);
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <ScreenHeader
        title="Accounts"
        subtitle="Balances are grouped by currency"
        right={<IconButton name="plus" accessibilityLabel="Add account" onPress={() => router.push('/accounts/add')} />}
      />

      <Card style={{ marginBottom: spacing.lg }}>
        <AppText variant="caption" muted uppercase>
          Total balance
        </AppText>
        {Object.keys(totalByCurrency).length === 0 ? (
          <AppText variant="title" weight="bold" style={{ marginTop: 4 }}>
            {formatCurrency(0, preferences.currency)}
          </AppText>
        ) : (
          Object.entries(totalByCurrency).map(([currency, total]) => (
            <AppText key={currency} variant="heading" weight="bold" tabular style={{ marginTop: 4 }}>
              {formatCurrency(total, currency, { masked: preferences.hideBalances })}
            </AppText>
          ))
        )}
        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          {visible.length} account{visible.length === 1 ? '' : 's'}
        </AppText>
      </Card>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon="wallet"
            title="No accounts yet"
            description="Add cash, a bank account or a card so transactions have somewhere to live."
            actionLabel="Add account"
            onAction={() => router.push('/accounts/add')}
          />
        </Card>
      ) : (
        visible.map((account) => (
          <AccountCard
            key={account.id}
            account={account}
            masked={preferences.hideBalances}
            onPress={() => router.push({ pathname: '/accounts/add', params: { id: account.id } })}
            onMenu={() => {
              loadArchived();
              setSelected(account);
            }}
          />
        ))
      )}

      <View style={{ height: spacing.md }} />

      <Sheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'Account'}
        subtitle={selected ? `${selected.type} · ${selected.currency}` : undefined}
      >
        {selected ? (
          <View style={{ gap: spacing.xs }}>
            <AppText
              variant="body"
              weight="semibold"
              color={colors.accent}
              onPress={() => {
                setSelected(null);
                router.push({ pathname: '/accounts/add', params: { id: selected.id } });
              }}
              style={{ paddingVertical: spacing.sm }}
            >
              Edit account details
            </AppText>
            <AppText
              variant="body"
              weight="semibold"
              onPress={() => archive(selected)}
              style={{ paddingVertical: spacing.sm }}
            >
              {selected.archived ? 'Restore account' : 'Archive account'}
            </AppText>
            <AppText
              variant="body"
              weight="semibold"
              color={colors.expense}
              onPress={() => remove(selected)}
              style={{ paddingVertical: spacing.sm }}
            >
              Delete account
            </AppText>
            <AppText
              variant="body"
              weight="semibold"
              muted
              onPress={() => {
                setShowArchived((value) => !value);
                loadArchived();
                setSelected(null);
              }}
              style={{ paddingVertical: spacing.sm }}
            >
              {showArchived ? 'Hide archived accounts' : 'Show archived accounts'}
            </AppText>
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}
