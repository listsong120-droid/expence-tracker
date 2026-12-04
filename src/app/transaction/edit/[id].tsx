import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { TransactionForm } from '../../../components/forms/TransactionForm';
import { AppText } from '../../../components/ui/AppText';
import { Screen } from '../../../components/ui/Screen';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { useTheme } from '../../../hooks/useTheme';
import { getTransaction } from '../../../database/repositories/transactions';
import type { Transaction } from '../../../types';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getTransaction(String(id))
      .then((result) => {
        if (!active) return;
        if (!result) setError('This transaction no longer exists.');
        else setTransaction(result);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load the transaction.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title="Edit transaction" />
        <View style={{ paddingTop: 40, alignItems: 'center' }}>
          <ActivityIndicator color={colors.accent} />
        </View>
      </Screen>
    );
  }

  if (error || !transaction) {
    return (
      <Screen>
        <ScreenHeader title="Edit transaction" />
        <AppText variant="body" muted>
          {error ?? 'Transaction not found.'}
        </AppText>
      </Screen>
    );
  }

  return <TransactionForm mode="edit" transaction={transaction} />;
}
